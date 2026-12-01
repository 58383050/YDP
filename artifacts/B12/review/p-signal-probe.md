P_SIGNAL_PROBE: BLOCKED（Pixiv 与 Yande.re 的匿名直连未收到 HTTP 响应，三站矩阵未取得完整站点证据）

B12 · seq 946 · 第二轮。取证于 2026-11-29，附录时间为 UTC。Windows PowerShell、curl 8.13.0、Node.js v24.21.0，仓库 HEAD `797ed3b`。五个参与对照的源码文件无工作树改动。范围为 Pixiv（P）、Yande.re（Y）、Danbooru（D）。Konachan 为可选项，本轮未测。

请求预算为 40 次，包含 36 次 Node 调用（13 次本地构造对照在内）、2 次 curl（其中 1 次为解析器诊断）、2 个额外网页工具入口。按显式调用计数，矩阵请求未观察到重定向。Node 对每条请求完成后等待 1,100 ms，同 URL 的命令级重试最多 1 次。请求无 Cookie、账号、Token 或 Authorization。首条 Pixiv curl 请求为连接超时，单次 Node 复核也为连接超时，两条均无 `EACCES`。报告沿用派单「允许写」和「交付格式」中指定的 `p-signal-probe.md`，上一轮原始报告保留在附录。

## 1. 四个问题的实测回答

1. **各站的「不存在」与「网络错误」能否区分？** D 的 API 可以区分本轮两类样本。D-A-M 的 `raw.status=404`、JSON `error=ActiveRecord::RecordNotFound` 与 D-A-DNS、D-A-TCP 的无 HTTP 状态有明确差异。代码对照分别为 `status=404 / errorKind=null` 和 `status=0 / errorKind=connection`。D-I-M-r1 也收到 404，范围只到构造的 CDN 路径。P/Y 的 API 和图片候选只观测到连接错误或超时，已验证代码如何识别暂时故障，站点侧不存在的响应尚缺。（§4.2–4.3，D-A-M、D-A-DNS、D-A-TCP、P-A-M、Y-A-M）
2. **404 是否只在「作品不存在」时出现？** 本轮已有一个不同的 404 来源。D-I-M-r1 的构造 CDN 路径返回普通 openresty HTML 404，D-A-M 返回作品 API 的结构化 404。两种状态同为 404，只有后者的正文指明该作品记录未找到。DNS、TCP、TLS 对照均无 HTTP 响应。这轮未观察到反爬返回的 404。（§4.3，D-I-M-r1、D-A-M、LOCAL-TLS）
3. **有无 HTTP 200 但正文表示「不存在」？** 本轮未取得这样的 200。D-A-E 的 200 包含作品 ID `8000000`，D-I-E-r1 的 200 含完整 JPEG。Y-A-M 未收到 HTTP 状态或正文，R-05 登记的 `200 + []` 在本轮尚未复现。（§4.3，D-A-E、D-I-E-r1、Y-A-M）
4. **403 是作品受限还是反爬？** 本轮没有收到 403，也没有权限状态已独立确认的匿名样本，无法实测二者是否可区分。D-A-E 与 D-A-M 响应均有 `server: cloudflare`，实际状态为 200 和 404。独立函数调用得到 `classifyOutcome('http_403') === 'temporary'`，这条证据只覆盖当前分类代码。（§4.3，D-A-E、D-A-M、CLASSIFIER-ONLY）

## 2. 实测矩阵

`—` 表示未收到 HTTP 状态、响应头或正文。curl 的 000 和代码的 0 是各自的无 HTTP 状态值。收到 HTTP 时，§4.3 记录 `content-type`、`content-length`、`retry-after` 中实际出现的头，以及正文前 200 字节或图片首 16 字节与总长。文本十六进制按原始正文截取。P 图片面及其对照带 `Referer: https://www.pixiv.net/`，其余请求无 Referer。D-I-E 是本轮 D-A-E 元数据返回的真实原图 URL。其他所用 CDN 构造见表。

| 站 | 面 | 存在（E） | 不存在／已删除（M） | 私有／受限（R） | 网络错误（N） |
|---|---|---|---|---|---|
| P | API | P-A-E · 已知样本 `130000000`：—／curl 连接超时，Node 复核为 `ConnectTimeoutError`。替代样本 `100000000` 两次无 HTTP，均无法验证存在 | P-A-M · 高位候选 `2000000000`：—／超时，未核失效 | 无法构造：无独立确认的私有作品 ID，也无匿名与已授权的对照样本 | P-A-DNS · —／`ENOTFOUND`。P-A-TCP · —／`ECONNREFUSED`。均为传输错误 |
| P | 图片 | P-I-E · —／超时，非真实作品 URL，未核图片存在 | P-I-M · —／超时，非真实作品 URL，未核图片缺失 | 无法构造：没有受限作品及其原图 URL | P-I-DNS · —／`.invalid` 主机请求超时，未取得解析异常。P-I-TCP · —／`ECONNREFUSED`。两次均为传输错误 |
| Y | API | Y-A-E、Y-A-E-r1 · 候选 `1000000`：—／`ECONNRESET`、`ConnectTimeoutError`，未核存在 | Y-A-M · 高位候选 `2000000000`：—／`ECONNRESET`，未核失效 | 无法构造：无独立确认的权限受限作品 ID，也无匿名与已授权的对照样本 | Y-A-DNS · —／`ENOTFOUND`。Y-A-TCP · —／`ECONNREFUSED`。均为传输错误 |
| Y | 图片 | Y-I-E · —／超时，非真实作品 URL，未核图片存在 | Y-I-M · —／超时，非真实作品 URL，未核图片缺失 | 无法构造：没有受限作品及其原图 URL | Y-I-DNS · —／`ENOTFOUND`。Y-I-TCP · —／`ECONNREFUSED`。均为传输错误 |
| D | API | D-A-E · **200**／JSON `id=8000000`、`is_deleted=false`，作品存在 | D-A-M · **404**／JSON `ActiveRecord::RecordNotFound`，支持该次请求未找到记录，ID 是否曾存在未知 | 无法构造：无独立确认的权限受限作品 ID，也无匿名与已授权的对照样本 | D-A-DNS · —／`ENOTFOUND`。D-A-TCP · —／`ECONNREFUSED`。均为传输错误 |
| D | 图片 | D-I-E → D-I-E-r1 · 首次超时，复跑 **200**／`image/jpeg`，378,149 字节，首 16 字节 `ffd8ffe000104a464946000101000001` | D-I-M → D-I-M-r1 · 首次 `ENOTFOUND`，复跑 **404**／openresty HTML，非真实作品 URL，只表明该路径未找到 | 无法构造：没有受限作品及其原图 URL | D-I-DNS · —／`ENOTFOUND`。D-I-TCP · —／`ECONNREFUSED`。均为传输错误 |

六条面均使用 `.invalid` 主机和已释放的本地端口制备错误，保留相应路径与请求头。五条得到 `ENOTFOUND`，P 图片面得到请求超时。六条闭口请求均得到 `ECONNREFUSED`。额外的 LOCAL-TLS 实际在 TLS 握手时返回 `ERR_SSL_WRONG_VERSION_NUMBER`，无 HTTP 响应。历史附录中的上一轮 P-I-N1 另外记录了该图片面 `ENOTFOUND`，与本轮 P-I-DNS 的超时分开保留。

## 3. 仓库代码层对照

§4 的 PowerShell 命令实际导入仓库现行模块，对同一个网络请求的 `httpGet` 返回值依次调用 `outcomeFromResponse` 和 `classifyOutcome`。原生 fetch 返回保持原样。D-A-M 表明这一通道的 `ok=true` 可以与 HTTP 404 同时出现。

| 实测 ID | `httpGet.ok` | `status` | `errorKind` | `redirectedOffDomain` | outcome | `classifyOutcome` |
|---|---|---:|---|---|---|---|
| D-A-E、D-I-E-r1 | true | 200 | null | false | `ok` | `Error: unknown_outcome:ok` |
| D-A-M、D-I-M-r1 | true | 404 | null | false | `http_404` | `Error: unknown_outcome:http_404` |
| P-A-E（Node 复核）、P-A-E-alt-r1、Y-A-E、Y-A-E-r1、Y-A-M、D-I-M 首跑 | false | 0 | `connection` | false | `connection` | `temporary` |
| 五条 `ENOTFOUND`、六条 `ECONNREFUSED`、LOCAL-TLS | false | 0 | `connection` | false | `connection` | `temporary` |
| P-A-E-alt、P-A-M、P-I-E、P-I-M、Y-I-E、Y-I-M、D-I-E 首跑、D-A-DELETED-LIST、Y-A-CONTROL、P-I-DNS | false | 0 | `timeout` | false | `timeout` | `temporary` |

适配器使用同一高位 ID。D 的现行适配器查询 `/posts.json?tags=...`，详情 404 来自另行实测的 `/posts/:id.json`。适配器结果只覆盖实际获得的网络故障。

| 实测 ID | 调用 | 实际结果 |
|---|---|---|
| P-AD-M | `createPixivClient({ headers }).fetchIllust('2000000000')` | `ok=false`、`outcome=timeout`、`illust=null` |
| Y-AD-M | `createMoebooruClient({ origin: 'https://yande.re', headers }).fetchPosts({ tags: 'id:2000000000', limit: 1 })` | `ok=false`、`outcome=connection`、`works=[]` |
| D-AD-M、D-AD-M-r1 | `createDanbooruClient({ headers }).fetchPosts({ tags: 'id:2000000000', limit: 1 })` | 两次均为 `ok=false`、`outcome=timeout`、`works=[]` |

### seq 946 判据清单

可判据 3 条

1. 传输错误 `connection` 属于暂时失败。DNS、TCP 和 TLS 对照均实测归入该类。
2. `timeout` 属于暂时失败。多条实际请求触发仓库超时并归入该类。
3. D 作品详情端点的 404 与 `ActiveRecord::RecordNotFound` 正文同时出现，能识别当前查询未找到记录。该观察的代码 outcome 为 `http_404`，当前分类器抛错。

不可判据 7 条

1. P API 的失效状态码或错误正文。
2. Y API 的 `200 + []` 作为失效信号。
3. 跨站点或跨端点将单次 404 视为来源确认永久删除。
4. 用构造 CDN 路径的 404 确定对应作品状态。
5. 单凭 403 识别作品受限或反爬拦截。
6. 从适配器网络失败后返回的空作品字段识别来源删除。
7. 以高位 ID 样本证明曾存在的作品后来被永久删除。本轮 D 的已删除列表补测超时，缺历史存在与后续删除的配对样本。

## 4. 命令与原始输出

### 4.1 首条请求与直连复核

在仓库根目录用 PowerShell 运行。首条命令未传 Referer。终端只显示了失败串和统计行。

```powershell
curl.exe -q --noproxy '*' --silent --show-error --connect-timeout 10 --max-time 18 --user-agent 'Mozilla/5.0 (compatible; R275MetadataProbe/1.0)' --include --write-out '\nCURL code=%{http_code} bytes=%{size_download} exit=%{exitcode} error=%{errormsg}\n' 'https://www.pixiv.net/ajax/illust/130000000' | ForEach-Object { if ($_.Length -gt 400) { $_.Substring(0,400) } else { $_ } }
```

```text
curl: (28) Connection timed out after 10007 milliseconds

CURL code=000 bytes=0 exit=28 error=Connection timed out after 10007 milliseconds
```

```powershell
@'
import { httpGet } from './src/server/platform/http-get.js';
import { outcomeFromResponse, classifyOutcome } from './src/server/platform/failure.js';
const url = 'https://www.pixiv.net/ajax/illust/130000000';
const native = globalThis.fetch;
globalThis.fetch = async (input, opts) => {
  try { const r = await native(input, opts); console.log(JSON.stringify({url:r.url,status:r.status,headers:Object.fromEntries(['content-type','content-length','retry-after','server','cf-mitigated','via'].map(k=>[k,r.headers.get(k)]))})); return r; }
  catch (e) { console.log(JSON.stringify({name:e.name,error:String(e),cause:String(e.cause),errors:e.cause?.errors?.map(String)})); throw e; }
};
const r = await httpGet(url,{headers:{'User-Agent':'Mozilla/5.0 (compatible; R275MetadataProbe/1.0)'},timeoutMs:17000,binary:true});
const outcome = outcomeFromResponse(r); let classification;
try { classification = classifyOutcome(outcome); } catch (e) { classification = String(e); }
console.log(JSON.stringify({ok:r.ok,status:r.status,errorKind:r.errorKind,redirectedOffDomain:r.redirectedOffDomain,outcome,classification,bodyBytes:r.body.length,first200Hex:Buffer.from(r.body).subarray(0,200).toString('hex')}));
'@ | node --input-type=module -
```

```jsonl
{"name":"TypeError","error":"TypeError: fetch failed","cause":"ConnectTimeoutError: Connect Timeout Error (attempted address: www.pixiv.net:443, timeout: 10000ms)"}
{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary","bodyBytes":0,"first200Hex":""}
```

解析器诊断及原始返回

```powershell
curl.exe -q --silent --show-error --connect-timeout 5 --max-time 8 --user-agent 'Mozilla/5.0 (compatible; R275MetadataProbe/1.0)' 'https://dns.google/resolve?name=yande.re&type=A'
```

```text
curl: (6) Could not resolve host: dns.google
```

另以网页工具 `open` 打开以下 URL。工具未返回 HTTP 响应头、状态或正文，这两项未用于判定站点行为。

```text
https://yande.re/post.json?tags=id%3A2000000000&limit=1
URL https://yande.re/post.json?limit=1&tags=id%3A2000000000 is not accessible via this tool.
https://danbooru.donmai.us/posts/2000000000.json
URL https://danbooru.donmai.us/posts/2000000000.json cannot be opened (non-retryable error)
```

### 4.2 矩阵、适配器与传输对照命令

以下脚本按附录记录顺序合并五次 `@' … '@ | node --input-type=module -` 调用。取证时每段共用同一导入与记录代码，并设置 `R275_APPEND_EVIDENCE=1` 同步追加 stdout。复跑默认关闭追加。若要严格重现进程边界，每次只保留对应阶段的调用，并在五次运行中重复公共代码。本地端口由系统每次分配。表格状态由 §4.1 和 §4.3 的实际输出填写。

```powershell
$env:R275_APPEND_EVIDENCE='0'
$common = @'
import { appendFileSync } from 'node:fs';
import { setTimeout as pause } from 'node:timers/promises';
import { createServer } from 'node:net';
import { httpGet } from './src/server/platform/http-get.js';
import { outcomeFromResponse, classifyOutcome } from './src/server/platform/failure.js';
import { createPixivClient } from './src/server/platform/adapters/pixiv.js';
import { createMoebooruClient } from './src/server/platform/adapters/yandere.js';
import { createDanbooruClient } from './src/server/platform/adapters/danbooru.js';

const ua = 'Mozilla/5.0 (compatible; R275MetadataProbe/1.0)';
const headers = referer => ({ 'User-Agent': ua, ...(referer ? { Referer: referer } : {}) });
const report = 'artifacts/B12/review/p-signal-probe.md';
let current;
const nativeFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  current.request = { url: String(url), headers: Object.fromEntries(new Headers(options.headers)), redirect: options.redirect };
  try {
    const response = await nativeFetch(url, options);
    const keys = ['content-type', 'content-length', 'retry-after', 'server', 'cf-mitigated', 'via', 'x-requires-login'];
    current.raw = {
      status: response.status, url: response.url, redirected: response.redirected,
      headers: Object.fromEntries(keys.map(key => [key, response.headers.get(key)]).filter(([, value]) => value !== null)),
    };
    return response;
  } catch (error) {
    current.transport = { error: String(error), cause: error.cause && String(error.cause),
      code: error.cause?.code, errors: error.cause?.errors?.map(String) };
    throw error;
  }
};

function classification(outcome) {
  try { return classifyOutcome(outcome); } catch (error) { return String(error); }
}

function output(entry) {
  const line = JSON.stringify(entry);
  console.log(line);
  if (process.env.R275_APPEND_EVIDENCE === '1') appendFileSync(report, line + '\n', 'utf8');
}

async function run(id, url, referer = '', timeoutMs = 6500) {
  current = { id, utc: new Date().toISOString(), timeoutMs };
  const result = await httpGet(url, { headers: headers(referer), timeoutMs, binary: true });
  const outcome = outcomeFromResponse(result);
  current.code = { ok: result.ok, status: result.status, errorKind: result.errorKind,
    redirectedOffDomain: result.redirectedOffDomain, outcome, classification: classification(outcome) };
  if (current.raw && result.ok) {
    const bytes = Buffer.from(result.body);
    current.raw.bytes = bytes.length;
    if (/^image\//i.test(result.headers.contentType)) {
      current.raw.first16Hex = bytes.subarray(0, 16).toString('hex');
    } else {
      const first = bytes.subarray(0, 200);
      current.raw.first200 = first.toString('utf8');
      current.raw.first200Hex = first.toString('hex');
    }
    if (/json/i.test(result.headers.contentType) && bytes.length) {
      try {
        const data = JSON.parse(bytes.toString('utf8'));
        const work = Array.isArray(data) ? data[0] : data.body ?? data;
        current.sample = {
          listLength: Array.isArray(data) ? data.length : undefined,
          id: work?.id ?? work?.illustId, original: work?.file_url ?? work?.urls?.original,
          apiError: data.error, deleted: work?.is_deleted, banned: work?.is_banned,
        };
      } catch {}
    }
  }
  output(current);
  await pause(1100);
}

async function adapter(id, invoke) {
  current = { id, utc: new Date().toISOString(), timeoutMs: 10000 };
  try {
    const result = await invoke();
    current.result = { ok: result.ok, outcome: result.outcome,
      ...(Object.hasOwn(result, 'works') ? { worksLength: result.works?.length } : { illustIsNull: result.illust === null }) };
  } catch (error) {
    current.threw = String(error);
  }
  output(current);
  await pause(1100);
}
'@

$api = @'
await run('Y-A-E', 'https://yande.re/post.json?tags=id%3A1000000&limit=1');
await run('D-A-E', 'https://danbooru.donmai.us/posts/8000000.json');
await run('P-A-M', 'https://www.pixiv.net/ajax/illust/2000000000');
await run('Y-A-M', 'https://yande.re/post.json?tags=id%3A2000000000&limit=1');
await run('D-A-M', 'https://danbooru.donmai.us/posts/2000000000.json');
'@

$apiExtra = @'
await run('Y-A-E-r1', 'https://yande.re/post.json?tags=id%3A1000000&limit=1', '', 12000);
await run('P-A-E-alt', 'https://www.pixiv.net/ajax/illust/100000000', '', 9000);
await run('D-A-DELETED-LIST', 'https://danbooru.donmai.us/posts.json?tags=status%3Adeleted+rating%3Ag&limit=1');
'@

$imagesAndAdapters = @'
await run('D-I-E', 'https://cdn.donmai.us/original/8c/72/8c72a2cdd88d442ad42a5f97a946e4ac.jpg');
await run('D-I-M', 'https://cdn.donmai.us/original/ff/ff/ffffffffffffffffffffffffffffffff.jpg');
await run('Y-I-E', 'https://files.yande.re/image/00000000000000000000000000000000/yande.re%201000000.jpg');
await run('Y-I-M', 'https://files.yande.re/image/ffffffffffffffffffffffffffffffff/yande.re%202000000000.jpg');
await run('P-I-E', 'https://i.pximg.net/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg', 'https://www.pixiv.net/');
await run('P-I-M', 'https://i.pximg.net/img-original/img/2025/01/01/00/00/00/2000000000_p0.jpg', 'https://www.pixiv.net/');
await adapter('P-AD-M', () => createPixivClient({ headers: headers() }).fetchIllust('2000000000'));
await adapter('Y-AD-M', () => createMoebooruClient({ origin: 'https://yande.re', headers: headers() }).fetchPosts({ tags: 'id:2000000000', limit: 1 }));
await adapter('D-AD-M', () => createDanbooruClient({ headers: headers() }).fetchPosts({ tags: 'id:2000000000', limit: 1 }));
'@

$retries = @'
await adapter('D-AD-M-r1', () => createDanbooruClient({ headers: headers() }).fetchPosts({ tags: 'id:2000000000', limit: 1 }));
await run('D-I-E-r1', 'https://cdn.donmai.us/original/8c/72/8c72a2cdd88d442ad42a5f97a946e4ac.jpg', '', 15000);
await run('D-I-M-r1', 'https://cdn.donmai.us/original/ff/ff/ffffffffffffffffffffffffffffffff.jpg', '', 8500);
await run('Y-A-CONTROL', 'https://yande.re/post.json?limit=1', '', 7500);
await run('P-A-E-alt-r1', 'https://www.pixiv.net/ajax/illust/100000000', '', 12000);
'@

$network = @'
const rows = [
  ['P-A', '/ajax/illust/130000000', ''],
  ['Y-A', '/post.json?tags=id%3A1000000&limit=1', ''],
  ['D-A', '/posts/8000000.json', ''],
  ['P-I', '/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg', 'https://www.pixiv.net/'],
  ['Y-I', '/image/00000000000000000000000000000000/yande.re%201000000.jpg', ''],
  ['D-I', '/original/8c/72/8c72a2cdd88d442ad42a5f97a946e4ac.jpg', ''],
];
function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}
function close(server) {
  return new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}
const reserve = createServer();
const closed = await listen(reserve);
await close(reserve);
output({ id: 'LOCAL-PORT', closed });
for (const [key, path, referer] of rows) {
  await run(key + '-DNS', 'http://seq946-r2-' + key.toLowerCase() + '.invalid' + path, referer, 5000);
  await run(key + '-TCP', 'http://127.0.0.1:' + closed + path, referer, 5000);
}
const plain = createServer(socket => {
  socket.on('error', () => {});
  socket.once('data', () => socket.end('HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\n\r\n'));
});
const plainPort = await listen(plain);
try {
  await run('LOCAL-TLS', 'https://127.0.0.1:' + plainPort + '/seq946', '', 5000);
} finally {
  await close(plain);
}
for (const outcome of ['http_403', 'source_confirmed_deleted']) output({ id: 'CLASSIFIER-ONLY', outcome, classification: classification(outcome) });
'@

foreach ($phase in @($api, $apiExtra, $imagesAndAdapters, $retries, $network)) {
  ($common + "`n" + $phase) | node --input-type=module -
}
```

### 4.3 本轮终端原始输出

每行对应一条原样 JSON 输出。适配器结果中 `worksLength=0` 表示返回的 `works` 是空数组，`illustIsNull=true` 表示 `illust` 为 null。Y 的额外不带 ID 对照，以及 D 的已删除列表补测，对作品存在性无新增 HTTP 证据。

```jsonl
{"id":"Y-A-E","utc":"2026-11-29T15:51:55.963Z","timeoutMs":6500,"request":{"url":"https://yande.re/post.json?tags=id%3A1000000&limit=1","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: read ECONNRESET","code":"ECONNRESET"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"D-A-E","utc":"2026-11-29T15:51:57.143Z","timeoutMs":6500,"request":{"url":"https://danbooru.donmai.us/posts/8000000.json","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"raw":{"status":200,"url":"https://danbooru.donmai.us/posts/8000000.json","redirected":false,"headers":{"content-type":"application/json; charset=utf-8","server":"cloudflare","via":"104.22.160.49, rke2-ingress-nginx-controller-x2tq7, ina/danbooru-5f6dd88b86-zj7pc"},"bytes":3410,"first200":"{\"id\":8000000,\"created_at\":\"2024-08-14T09:51:13.933-04:00\",\"uploader_id\":521113,\"score\":1966,\"source\":\"https://twitter.com/KIO_is_here/status/1817800557282959533\",\"md5\":\"8c72a2cdd88d442ad42a5f97a946e4","first200Hex":"7b226964223a383030303030302c22637265617465645f6174223a22323032342d30382d31345430393a35313a31332e3933332d30343a3030222c2275706c6f616465725f6964223a3532313131332c2273636f7265223a313936362c22736f75726365223a2268747470733a2f2f747769747465722e636f6d2f4b494f5f69735f686572652f7374617475732f31383137383030353537323832393539353333222c226d6435223a22386337326132636464383864343432616434326135663937613934366534"},"code":{"ok":true,"status":200,"errorKind":null,"redirectedOffDomain":false,"outcome":"ok","classification":"Error: unknown_outcome:ok"},"sample":{"id":8000000,"original":"https://cdn.donmai.us/original/8c/72/8c72a2cdd88d442ad42a5f97a946e4ac.jpg","deleted":false,"banned":false}}
{"id":"P-A-M","utc":"2026-11-29T15:52:00.679Z","timeoutMs":6500,"request":{"url":"https://www.pixiv.net/ajax/illust/2000000000","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}
{"id":"Y-A-M","utc":"2026-11-29T15:52:08.296Z","timeoutMs":6500,"request":{"url":"https://yande.re/post.json?tags=id%3A2000000000&limit=1","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: read ECONNRESET","code":"ECONNRESET"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"D-A-M","utc":"2026-11-29T15:52:10.425Z","timeoutMs":6500,"request":{"url":"https://danbooru.donmai.us/posts/2000000000.json","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"raw":{"status":404,"url":"https://danbooru.donmai.us/posts/2000000000.json","redirected":false,"headers":{"content-type":"application/json; charset=utf-8","server":"cloudflare","via":"104.22.72.67, rke2-ingress-nginx-controller-x2tq7, ame/danbooru-5f6dd88b86-jwjjs"},"bytes":243,"first200":"{\"success\":false,\"error\":\"ActiveRecord::RecordNotFound\",\"message\":\"That record was not found.\",\"backtrace\":[\"app/controllers/posts_controller.rb:33:in 'PostsController#show'\",\"app/logical/rack_server_","first200Hex":"7b2273756363657373223a66616c73652c226572726f72223a224163746976655265636f72643a3a5265636f72644e6f74466f756e64222c226d657373616765223a2254686174207265636f726420776173206e6f7420666f756e642e222c226261636b7472616365223a5b226170702f636f6e74726f6c6c6572732f706f7374735f636f6e74726f6c6c65722e72623a33333a696e2027506f737473436f6e74726f6c6c65722373686f7727222c226170702f6c6f676963616c2f7261636b5f7365727665725f"},"code":{"ok":true,"status":404,"errorKind":null,"redirectedOffDomain":false,"outcome":"http_404","classification":"Error: unknown_outcome:http_404"},"sample":{"apiError":"ActiveRecord::RecordNotFound"}}
{"id":"Y-A-E-r1","utc":"2026-11-29T15:52:25.896Z","timeoutMs":12000,"request":{"url":"https://yande.re/post.json?tags=id%3A1000000&limit=1","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"ConnectTimeoutError: Connect Timeout Error (attempted address: yande.re:443, timeout: 10000ms)","code":"UND_ERR_CONNECT_TIMEOUT"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"P-A-E-alt","utc":"2026-11-29T15:52:37.708Z","timeoutMs":9000,"request":{"url":"https://www.pixiv.net/ajax/illust/100000000","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}
{"id":"D-A-DELETED-LIST","utc":"2026-11-29T15:52:47.835Z","timeoutMs":6500,"request":{"url":"https://danbooru.donmai.us/posts.json?tags=status%3Adeleted+rating%3Ag&limit=1","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}
{"id":"D-I-E","utc":"2026-11-29T15:53:15.571Z","timeoutMs":6500,"request":{"url":"https://cdn.donmai.us/original/8c/72/8c72a2cdd88d442ad42a5f97a946e4ac.jpg","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}
{"id":"D-I-M","utc":"2026-11-29T15:53:23.198Z","timeoutMs":6500,"request":{"url":"https://cdn.donmai.us/original/ff/ff/ffffffffffffffffffffffffffffffff.jpg","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: getaddrinfo ENOTFOUND cdn.donmai.us","code":"ENOTFOUND"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-I-E","utc":"2026-11-29T15:53:27.779Z","timeoutMs":6500,"request":{"url":"https://files.yande.re/image/00000000000000000000000000000000/yande.re%201000000.jpg","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}
{"id":"Y-I-M","utc":"2026-11-29T15:53:35.395Z","timeoutMs":6500,"request":{"url":"https://files.yande.re/image/ffffffffffffffffffffffffffffffff/yande.re%202000000000.jpg","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}
{"id":"P-I-E","utc":"2026-11-29T15:53:43.008Z","timeoutMs":6500,"request":{"url":"https://i.pximg.net/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg","headers":{"referer":"https://www.pixiv.net/","user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}
{"id":"P-I-M","utc":"2026-11-29T15:53:50.634Z","timeoutMs":6500,"request":{"url":"https://i.pximg.net/img-original/img/2025/01/01/00/00/00/2000000000_p0.jpg","headers":{"referer":"https://www.pixiv.net/","user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}
{"id":"P-AD-M","utc":"2026-11-29T15:53:58.240Z","timeoutMs":10000,"request":{"url":"https://www.pixiv.net/ajax/illust/2000000000","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"result":{"ok":false,"outcome":"timeout","illustIsNull":true}}
{"id":"Y-AD-M","utc":"2026-11-29T15:54:09.355Z","timeoutMs":10000,"request":{"url":"https://yande.re/post.json?tags=id%3A2000000000&limit=1","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: read ECONNRESET","code":"ECONNRESET"},"result":{"ok":false,"outcome":"connection","worksLength":0}}
{"id":"D-AD-M","utc":"2026-11-29T15:54:17.506Z","timeoutMs":10000,"request":{"url":"https://danbooru.donmai.us/posts.json?tags=id%3A2000000000&limit=1","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"result":{"ok":false,"outcome":"timeout","worksLength":0}}
{"id":"D-AD-M-r1","utc":"2026-11-29T15:54:41.255Z","timeoutMs":10000,"request":{"url":"https://danbooru.donmai.us/posts.json?tags=id%3A2000000000&limit=1","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"result":{"ok":false,"outcome":"timeout","worksLength":0}}
{"id":"D-I-E-r1","utc":"2026-11-29T15:54:52.375Z","timeoutMs":15000,"request":{"url":"https://cdn.donmai.us/original/8c/72/8c72a2cdd88d442ad42a5f97a946e4ac.jpg","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"raw":{"status":200,"url":"https://cdn.donmai.us/original/8c/72/8c72a2cdd88d442ad42a5f97a946e4ac.jpg","redirected":false,"headers":{"content-type":"image/jpeg","content-length":"378149","server":"cloudflare","via":"bijou/danbooru-images-bf6bcffb9-sb2nj"},"bytes":378149,"first16Hex":"ffd8ffe000104a464946000101000001"},"code":{"ok":true,"status":200,"errorKind":null,"redirectedOffDomain":false,"outcome":"ok","classification":"Error: unknown_outcome:ok"}}
{"id":"D-I-M-r1","utc":"2026-11-29T15:54:56.570Z","timeoutMs":8500,"request":{"url":"https://cdn.donmai.us/original/ff/ff/ffffffffffffffffffffffffffffffff.jpg","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"raw":{"status":404,"url":"https://cdn.donmai.us/original/ff/ff/ffffffffffffffffffffffffffffffff.jpg","redirected":false,"headers":{"content-type":"text/html; charset=utf-8","server":"cloudflare","via":"104.23.221.110, rke2-ingress-nginx-controller-8nfkd, bijou/danbooru-images-56fb9544cd-9hljf"},"bytes":150,"first200":"<html>\r\n<head><title>404 Not Found</title></head>\r\n<body>\r\n<center><h1>404 Not Found</h1></center>\r\n<hr><center>openresty</center>\r\n</body>\r\n</html>\r\n","first200Hex":"3c68746d6c3e0d0a3c686561643e3c7469746c653e343034204e6f7420466f756e643c2f7469746c653e3c2f686561643e0d0a3c626f64793e0d0a3c63656e7465723e3c68313e343034204e6f7420466f756e643c2f68313e3c2f63656e7465723e0d0a3c68723e3c63656e7465723e6f70656e72657374793c2f63656e7465723e0d0a3c2f626f64793e0d0a3c2f68746d6c3e0d0a"},"code":{"ok":true,"status":404,"errorKind":null,"redirectedOffDomain":false,"outcome":"http_404","classification":"Error: unknown_outcome:http_404"}}
{"id":"Y-A-CONTROL","utc":"2026-11-29T15:54:58.072Z","timeoutMs":7500,"request":{"url":"https://yande.re/post.json?limit=1","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}
{"id":"P-A-E-alt-r1","utc":"2026-11-29T15:55:06.691Z","timeoutMs":12000,"request":{"url":"https://www.pixiv.net/ajax/illust/100000000","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"ConnectTimeoutError: Connect Timeout Error (attempted address: www.pixiv.net:443, timeout: 10000ms)","code":"UND_ERR_CONNECT_TIMEOUT"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"LOCAL-PORT","closed":6578}
{"id":"P-A-DNS","utc":"2026-11-29T15:55:22.215Z","timeoutMs":5000,"request":{"url":"http://seq946-r2-p-a.invalid/ajax/illust/130000000","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: getaddrinfo ENOTFOUND seq946-r2-p-a.invalid","code":"ENOTFOUND"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"P-A-TCP","utc":"2026-11-29T15:55:23.376Z","timeoutMs":5000,"request":{"url":"http://127.0.0.1:6578/ajax/illust/130000000","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: connect ECONNREFUSED 127.0.0.1:6578","code":"ECONNREFUSED"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-A-DNS","utc":"2026-11-29T15:55:24.490Z","timeoutMs":5000,"request":{"url":"http://seq946-r2-y-a.invalid/post.json?tags=id%3A1000000&limit=1","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: getaddrinfo ENOTFOUND seq946-r2-y-a.invalid","code":"ENOTFOUND"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-A-TCP","utc":"2026-11-29T15:55:25.625Z","timeoutMs":5000,"request":{"url":"http://127.0.0.1:6578/post.json?tags=id%3A1000000&limit=1","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: connect ECONNREFUSED 127.0.0.1:6578","code":"ECONNREFUSED"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"D-A-DNS","utc":"2026-11-29T15:55:26.730Z","timeoutMs":5000,"request":{"url":"http://seq946-r2-d-a.invalid/posts/8000000.json","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: getaddrinfo ENOTFOUND seq946-r2-d-a.invalid","code":"ENOTFOUND"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"D-A-TCP","utc":"2026-11-29T15:55:27.878Z","timeoutMs":5000,"request":{"url":"http://127.0.0.1:6578/posts/8000000.json","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: connect ECONNREFUSED 127.0.0.1:6578","code":"ECONNREFUSED"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"P-I-DNS","utc":"2026-11-29T15:55:28.981Z","timeoutMs":5000,"request":{"url":"http://seq946-r2-p-i.invalid/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg","headers":{"referer":"https://www.pixiv.net/","user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"AbortError: This operation was aborted"},"code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}
{"id":"P-I-TCP","utc":"2026-11-29T15:55:35.094Z","timeoutMs":5000,"request":{"url":"http://127.0.0.1:6578/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg","headers":{"referer":"https://www.pixiv.net/","user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: connect ECONNREFUSED 127.0.0.1:6578","code":"ECONNREFUSED"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-I-DNS","utc":"2026-11-29T15:55:36.207Z","timeoutMs":5000,"request":{"url":"http://seq946-r2-y-i.invalid/image/00000000000000000000000000000000/yande.re%201000000.jpg","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: getaddrinfo ENOTFOUND seq946-r2-y-i.invalid","code":"ENOTFOUND"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-I-TCP","utc":"2026-11-29T15:55:38.394Z","timeoutMs":5000,"request":{"url":"http://127.0.0.1:6578/image/00000000000000000000000000000000/yande.re%201000000.jpg","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: connect ECONNREFUSED 127.0.0.1:6578","code":"ECONNREFUSED"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"D-I-DNS","utc":"2026-11-29T15:55:39.500Z","timeoutMs":5000,"request":{"url":"http://seq946-r2-d-i.invalid/original/8c/72/8c72a2cdd88d442ad42a5f97a946e4ac.jpg","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: getaddrinfo ENOTFOUND seq946-r2-d-i.invalid","code":"ENOTFOUND"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"D-I-TCP","utc":"2026-11-29T15:55:41.687Z","timeoutMs":5000,"request":{"url":"http://127.0.0.1:6578/original/8c/72/8c72a2cdd88d442ad42a5f97a946e4ac.jpg","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: connect ECONNREFUSED 127.0.0.1:6578","code":"ECONNREFUSED"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"LOCAL-TLS","utc":"2026-11-29T15:55:42.803Z","timeoutMs":5000,"request":{"url":"https://127.0.0.1:6889/seq946","headers":{"user-agent":"Mozilla/5.0 (compatible; R275MetadataProbe/1.0)"},"redirect":"follow"},"transport":{"error":"TypeError: fetch failed","cause":"Error: 5C8A0000:error:0A00010B:SSL routines:tls_validate_record_header:wrong version number:openssl\\ssl\\record\\methods\\tlsany_meth.c:78:\n","code":"ERR_SSL_WRONG_VERSION_NUMBER"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"CLASSIFIER-ONLY","outcome":"http_403","classification":"temporary"}
{"id":"CLASSIFIER-ONLY","outcome":"source_confirmed_deleted","classification":"permanent"}
```

### 4.4 上一轮原始报告（归档）

<details>
<summary>展开前一轮证据</summary>

~~~~~~~markdown
P_SIGNAL_PROBE: BLOCKED（匿名直连未收到站点 HTTP 响应，无法核实作品状态及删除信号）

范围为 Pixiv（P）、Yande.re（Y）、Danbooru（D）。Konachan 为可选，本轮未测。取证时间见附录各条 UTC 时间戳。终端环境为 Windows、Node.js v24.21.0，仓库 HEAD 为 `797ed3b`，参与取证的五个源码文件在定向 `git status` 中无工作树变更。终端共发起 36 次请求（Node 34、curl 2），另有网页取证工具的 3 个公开 URL 打开项，合计 39 个探测入口。没有观察到 HTTP 重定向。Node 每条完成后等 1,100 ms，未配置客户端应用层自动重试，相同 URL 在终端最多额外复核一次。终端请求未设置 Cookie、账号、Token 或 Authorization，采用直连。N2 直接访问本地示例端口并收到了 HTTP 400。

## 1. 四个问题

1. **「不存在」与「网络错误」能否区分？** P/Y/D 的网络错误在 `transportError/cause` 和代码表的 `status/errorKind` 两列可识别。六条路径的 N1/N3 实测分别是 `ENOTFOUND` 和 `ECONNREFUSED`，均落为 `0/connection`。各站失效候选 P-A-M、Y-A-M、D-A-M 也都是出站连接阶段 `EACCES`，本轮缺源站失效响应，逐站对照未完成。
2. **404 是否只在「不存在」时出现？** 本轮未收到 HTTP 404，也没有采到反爬返回 404 的例子。P-A-N1 是 DNS 无法解析，P-A-N3 是 TCP 拒绝连接，两格都没有 HTTP 响应。D-A-M 的 curl 复核也为 `http_code=000`。这些结果仅覆盖所制备的网络故障，无法核定任何站点的 404 唯一性。
3. **有无 HTTP 200 但正文表示「不存在」？** 本轮未取得这样的正文。Y-A-M 在连接阶段返回 `EACCES`，P-A-M 也未收到正文。仓库 R-05 的 Y 站 200 + `[]` 是既有记录，本次没有复现该形态。
4. **403 是作品受限还是反爬？** 本轮未采到 HTTP 403。D-A-R 无已知权限受限作品可核，D-A-E 的终端连接失败，公开网页入口也未提供 HTTP 状态，无法用实测区分两种来源。附录的独立函数调用只证实 `classifyOutcome('http_403')` 当下返回 `temporary`。

## 2. 实测矩阵

每行四个情形格。`—` 表示未收到 HTTP 状态、响应头和正文，代码的 `status=0` 为通道返回值。`EACCES`、`ENOTFOUND`、`ECONNREFUSED` 与超时的实际错误文本见 §4.2。可以复跑的参数按格号在命令和原始输出中对应。所有已探测格均无可唯一判定作品不存在的结果。

| 站 | 面 | 存在（E） | 不存在／已删除（M） | 私有／受限（R） | 网络错误（N） |
|---|---|---|---|---|---|
| P | API | P-A-E · — / `EACCES`，curl 同 URL 复核退出码 7（此前已见存活的 `130000000` 本轮未复现） | P-A-M · — / `EACCES`，失效候选未核 | P-A-R · 无法构造：无已知私有作品 ID、无账号或 Cookie | P-A-N1 · — / `ENOTFOUND`；P-A-N3 · — / `ECONNREFUSED`。两项均为网络错误 |
| P | 图片 | P-I-E · — / `EACCES`，非真实作品 URL，无法验证存在 | P-I-M · — / `EACCES`，非真实作品 URL，无法验证删除 | P-I-R · 无法构造：未取得可验证的受限原图 URL | P-I-N1 · — / `ENOTFOUND`；P-I-N3 · — / `ECONNREFUSED`。两项均为网络错误 |
| Y | API | Y-A-E · — / `EACCES`，存活候选 `1000000` 未核 | Y-A-M · — / `EACCES`，失效候选未核 | Y-A-R · 无法构造：无已知权限受限作品 ID，也无可比的已授权观测 | Y-A-N1 · — / `ENOTFOUND`；Y-A-N3 · — / `ECONNREFUSED`。两项均为网络错误 |
| Y | 图片 | Y-I-E · — / 超时，非真实作品 URL，无法验证存在 | Y-I-M · — / 超时，非真实作品 URL，无法验证删除 | Y-I-R · 无法构造：未取得可验证的受限原图 URL | Y-I-N1 · — / `ENOTFOUND`；Y-I-N3 · — / `ECONNREFUSED`。两项均为网络错误 |
| D | API | D-A-E · — / `EACCES`，存活候选 `8000000` 未核 | D-A-M · — / `EACCES`，curl 同 URL 复核状态 `000` / 退出码 7，失效候选未核 | D-A-R · 无法构造：无已知权限受限作品 ID、无账号或 Cookie | D-A-N1 · — / `ENOTFOUND`；D-A-N3 · — / `ECONNREFUSED`。两项均为网络错误 |
| D | 图片 | D-I-E · — / `EACCES`（聚合连接错误），非真实作品 URL，无法验证存在 | D-I-M · — / `EACCES`（聚合连接错误），非真实作品 URL，无法验证删除 | D-I-R · 无法构造：未取得可验证的受限原图 URL | D-I-N1 · — / `ENOTFOUND`；D-I-N3 · — / `ECONNREFUSED`。两项均为网络错误 |

三站 M 格统一使用高位 ID `2000000000` 作为失效候选。它的源站状态及是否曾存在均未取得证据。图片 E/M 格采用任务允许的构造路径，日期或哈希为探测用值。N1/N3 对六条 API／图片路径分别把主机改成 `.invalid` 域名或本地闭口，保留路径和请求头。N2 曾使用示例端口 `7917`，实测有监听并在六条路径均返回 HTTP 400，`content-length: 0`，正文为空，未见 `content-type` 或 `retry-after`。补测使用 `49163`，`netstat` 未列出该端口的监听，六次均拒绝连接。另起单次本地 HTTP 服务接受连接后保持静默，LOCAL-N4 实测 1,200 ms 超时。

## 3. 代码层对照

附录命令直接调用 `httpGet`。监听代码将同一个原生 fetch 响应原样交还给它，同时记录实际状态和响应头。每次把实际返回值交给 `outcomeFromResponse`，再把所得 outcome 交给 `classifyOutcome`。N2 的本地 HTTP 400 表明这一调用链的 `ok=true` 可以与非 2xx 一起出现。

| 实测 ID | `httpGet.ok` | `status` | `errorKind` | `redirectedOffDomain` | `outcomeFromResponse` | `classifyOutcome` |
|---|---|---:|---|---|---|---|
| P-A-E、P-A-M、Y-A-E、Y-A-M、D-A-E、D-A-M | false | 0 | connection | false | connection | temporary |
| P-I-E、P-I-M、D-I-E、D-I-M | false | 0 | connection | false | connection | temporary |
| Y-I-E、Y-I-M、LOCAL-N4 | false | 0 | timeout | false | timeout | temporary |
| 六条面各自的 N1（DNS）和 N3（闭口） | false | 0 | connection | false | connection | temporary |
| 六条面各自的 N2（本地监听端口） | true | 400 | null | false | http_400 | `Error: unknown_outcome:http_400` |

适配器复跑使用同一个高位失效候选。D 的现行适配器公开方法 `fetchPosts` 走列表查询，详情路径由 D-A-M 直接交给 `httpGet`。三项适配器输出对应连接失败，作品状态仍未知。

| 实测 ID | 原样调用 | 实际返回 |
|---|---|---|
| P-AD-M | `createPixivClient({headers}).fetchIllust('2000000000')` | `{"ok":false,"outcome":"connection","illust":null}` |
| Y-AD-M | `createMoebooruClient({origin:'https://yande.re',headers}).fetchPosts({tags:'id:2000000000',limit:1})` | `{"ok":false,"outcome":"connection","works":[]}` |
| D-AD-M | `createDanbooruClient({headers}).fetchPosts({tags:'id:2000000000',limit:1})` | `{"ok":false,"outcome":"connection","works":[]}` |

三站的 6 个网络错误格各有 DNS 和本地闭口两种对照。12 个公开端点 E/M 格均发起请求但未获 HTTP 证据，6 个权限格无法制备。

- **可判据 1**将实际 `errorKind=connection` 归入暂时失败，实测见 12 个 N1/N3 对照及直连 `EACCES` 路径。
- **可判据 2**将实际 `errorKind=timeout` 归入暂时失败，实测见两条 Y 图片路径和 LOCAL-N4。
- **不可判据 6 项**依次为单次 404、200 携带空列表或错误对象、单次 403、构造 CDN URL 的响应、连接失败时适配器的空作品字段，以及本地监听端口的 HTTP 400。本轮没有可确认永久删除的实测信号。

## 4. 命令与原始输出

### 4.1 Node 出站命令

在仓库根目录用 PowerShell 执行。下列脚本按三段重现本轮的 `@' … '@ | node --input-type=module -` 命令。实测阶段 `output` 中的同步写入将每条 stdout 追加到了本报告。复跑命令去掉记录追加行，结果输出到终端。执行单段时可把末尾的列表改为相应的 `$phase1`、`$phase2` 或 `$phase3`。

`ua` 是显式发送的 User-Agent。P 图片面和其网络对照带 `Referer: https://www.pixiv.net/`，其他请求未设置 Referer。从未收到 HTTP 且观察到 fetch 异常时，输出为 `transportError` 与实际 cause 字符串。收到 HTTP 时，`raw` 记录状态、可见响应头以及应用获得的正文长度和字节片段。

```powershell
$common = @'
import { appendFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { httpGet } from './src/server/platform/http-get.js';
import { outcomeFromResponse, classifyOutcome } from './src/server/platform/failure.js';
import { createPixivClient } from './src/server/platform/adapters/pixiv.js';
import { createMoebooruClient } from './src/server/platform/adapters/yandere.js';
import { createDanbooruClient } from './src/server/platform/adapters/danbooru.js';

const report = 'artifacts/B12/review/p-signal-probe.md';
const ua = 'R275-seq946-public-probe/1.0';
const nativeFetch = globalThis.fetch;
let evidence;
globalThis.fetch = async (url, options) => {
  evidence.request = { url: String(url), headers: Object.fromEntries(new Headers(options.headers)), redirect: options.redirect };
  try {
    const response = await nativeFetch(url, options);
    evidence.raw = { status: response.status, finalUrl: response.url, redirected: response.redirected };
    for (const key of ['content-type','content-length','retry-after','server','cf-mitigated','via']) {
      const value = response.headers.get(key);
      if (value !== null) evidence.raw[key] = value;
    }
    return response;
  } catch (error) {
    evidence.transportError = String(error);
    const cause = error.cause;
    if (cause) evidence.cause = { message: String(cause), code: cause.code, syscall: cause.syscall };
    if (cause instanceof AggregateError) evidence.errors = cause.errors.map(String);
    throw error;
  }
};
const headersFor = (referer) => ({ 'user-agent': ua, ...(referer ? {referer} : {}) });
function output(entry) {
  const line = JSON.stringify(entry);
  console.log(line);
  appendFileSync(report, line + '\n', 'utf8');
}
async function run(id, url, binary = false, referer = '', timeoutMs = 10000, inspect = false) {
  evidence = {id, utc: new Date().toISOString(), timeoutMs, binary};
  const res = await httpGet(url, {timeoutMs, headers: headersFor(referer), binary});
  const outcome = outcomeFromResponse(res);
  let classification;
  try {
    classification = classifyOutcome(outcome);
  } catch (error) {
    classification = String(error);
  }
  const bytes = Buffer.from(res.body);
  const isImage = res.headers.contentType.startsWith('image/');
  const imageMagic = isImage || bytes.subarray(0, 3).toString('hex') === 'ffd8ff' ||
    bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  if (evidence.raw) {
    evidence.raw.bodyBytes = bytes.length;
    if (imageMagic) {
      evidence.raw.first16Hex = bytes.subarray(0, 16).toString('hex');
    } else {
      evidence.raw.first200 = bytes.subarray(0, 200).toString('utf8');
      evidence.raw.first200Hex = bytes.subarray(0, 200).toString('hex');
    }
    if (inspect && bytes.length && res.headers.contentType.includes('json')) {
      try {
        const body = JSON.parse(res.body);
        const work = Array.isArray(body) ? body[0] : body.body ?? body;
        evidence.sample = { listLength: Array.isArray(body) ? body.length : undefined,
          id: work?.id ?? work?.illustId, original: work?.urls?.original ?? work?.file_url,
          rating: work?.rating ?? work?.xRestrict, deleted: work?.is_deleted ?? work?.isDeleted,
          restricted: work?.is_banned, error: body.error };
      } catch {}
    }
  }
  evidence.code = {ok:res.ok,status:res.status,errorKind:res.errorKind,redirectedOffDomain:res.redirectedOffDomain,outcome,classification};
  output(evidence);
  await delay(1100);
}
async function adapter(id, invoke) {
  evidence = {id, utc: new Date().toISOString(), timeoutMs:10000};
  try {
    evidence.result = await invoke();
  } catch (error) {
    evidence.thrown = String(error);
  }
  output(evidence);
  await delay(1100);
}
'@

$phase1 = @'
await run('P-A-E','https://www.pixiv.net/ajax/illust/130000000',false,'',10000,true);
await run('Y-A-E','https://yande.re/post.json?tags=id%3A1000000&limit=1',false,'',10000,true);
await run('D-A-E','https://danbooru.donmai.us/posts/8000000.json',false,'',10000,true);
await run('P-A-M','https://www.pixiv.net/ajax/illust/2000000000',false,'',10000,true);
await run('Y-A-M','https://yande.re/post.json?tags=id%3A2000000000&limit=1',false,'',10000,true);
await run('D-A-M','https://danbooru.donmai.us/posts/2000000000.json',false,'',10000,true);
'@

$phase2 = @'
const targets = [
  ['P-A', '/ajax/illust/130000000', false, ''],
  ['Y-A', '/post.json?tags=id%3A1000000&limit=1', false, ''],
  ['D-A', '/posts/8000000.json', false, ''],
  ['P-I', '/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg', true, 'https://www.pixiv.net/'],
  ['Y-I', '/image/00000000000000000000000000000000/yande.re%201000000.jpg', true, ''],
  ['D-I', '/original/00/00/00000000000000000000000000000000.jpg', true, ''],
];
for (const [id, path, binary, referer] of targets) {
  await run(id + '-N1', 'http://seq946-' + id.toLowerCase() + '.invalid' + path, binary, referer);
  await run(id + '-N2', 'http://127.0.0.1:7917' + path, binary, referer);
}
const headers = headersFor('');
await adapter('P-AD-M', () => createPixivClient({headers}).fetchIllust('2000000000'));
await adapter('Y-AD-M', () => createMoebooruClient({origin:'https://yande.re',headers}).fetchPosts({tags:'id:2000000000',limit:1}));
await adapter('D-AD-M', () => createDanbooruClient({headers}).fetchPosts({tags:'id:2000000000',limit:1}));
'@

$phase3 = @'
const targets = [
  ['P-A', '/ajax/illust/130000000', false, ''],
  ['Y-A', '/post.json?tags=id%3A1000000&limit=1', false, ''],
  ['D-A', '/posts/8000000.json', false, ''],
  ['P-I', '/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg', true, 'https://www.pixiv.net/'],
  ['Y-I', '/image/00000000000000000000000000000000/yande.re%201000000.jpg', true, ''],
  ['D-I', '/original/00/00/00000000000000000000000000000000.jpg', true, ''],
];

for (const [id, path, binary, referer] of targets) {
  await run(id + '-N3', 'http://127.0.0.1:49163' + path, binary, referer);
}
const cdn = [
  ['P-I-E','https://i.pximg.net/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg','https://www.pixiv.net/'],
  ['Y-I-E','https://files.yande.re/image/00000000000000000000000000000000/yande.re%201000000.jpg',''],
  ['D-I-E','https://cdn.donmai.us/original/00/00/00000000000000000000000000000000.jpg',''],
  ['P-I-M','https://i.pximg.net/img-original/img/2025/01/01/00/00/00/2000000000_p0.jpg','https://www.pixiv.net/'],
  ['Y-I-M','https://files.yande.re/image/ffffffffffffffffffffffffffffffff/yande.re%202000000000.jpg',''],
  ['D-I-M','https://cdn.donmai.us/original/ff/ff/ffffffffffffffffffffffffffffffff.jpg',''],
];
for (const [id, url, referer] of cdn) {
  await run(id, url, true, referer);
}
const {createServer} = await import('node:http');
const stall = createServer(() => {});
try {
  await new Promise((resolve, reject) => {
    stall.once('error', reject);
    stall.listen(0, '127.0.0.1', resolve);
  });
  await run('LOCAL-N4', 'http://127.0.0.1:' + stall.address().port + '/seq946-timeout', false, '', 1200);
} catch (error) {
  output({id:'LOCAL-N4-SETUP', error:String(error)});
} finally {
  if (stall.listening) {
    stall.closeAllConnections();
    await new Promise(resolve => stall.close(resolve));
  }
}
'@

$replayCommon = $common -replace '(?m)^  appendFileSync\(report, line[^\r\n]*\r?\n', ''
foreach ($phase in @($phase1, $phase2, $phase3)) {
  ($replayCommon + [Environment]::NewLine + $phase) | node --input-type=module -
}
```

### 4.2 Node 终端原始输出

```jsonl
{"id":"P-A-E","utc":"2026-11-29T15:44:24.699Z","timeoutMs":10000,"binary":false,"request":{"url":"https://www.pixiv.net/ajax/illust/130000000","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect EACCES 202.160.130.118:443","code":"EACCES","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-A-E","utc":"2026-11-29T15:44:26.903Z","timeoutMs":10000,"binary":false,"request":{"url":"https://yande.re/post.json?tags=id%3A1000000&limit=1","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect EACCES 108.160.169.186:443","code":"EACCES","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"D-A-E","utc":"2026-11-29T15:44:35.100Z","timeoutMs":10000,"binary":false,"request":{"url":"https://danbooru.donmai.us/posts/8000000.json","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect EACCES 31.13.94.41:443","code":"EACCES","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"P-A-M","utc":"2026-11-29T15:44:36.228Z","timeoutMs":10000,"binary":false,"request":{"url":"https://www.pixiv.net/ajax/illust/2000000000","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect EACCES 202.160.130.118:443","code":"EACCES","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-A-M","utc":"2026-11-29T15:44:37.344Z","timeoutMs":10000,"binary":false,"request":{"url":"https://yande.re/post.json?tags=id%3A2000000000&limit=1","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect EACCES 108.160.169.186:443","code":"EACCES","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"D-A-M","utc":"2026-11-29T15:44:38.452Z","timeoutMs":10000,"binary":false,"request":{"url":"https://danbooru.donmai.us/posts/2000000000.json","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect EACCES 31.13.94.41:443","code":"EACCES","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"P-A-N1","utc":"2026-11-29T15:45:22.085Z","timeoutMs":10000,"binary":false,"request":{"url":"http://seq946-p-a.invalid/ajax/illust/130000000","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: getaddrinfo ENOTFOUND seq946-p-a.invalid","code":"ENOTFOUND","syscall":"getaddrinfo"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"P-A-N2","utc":"2026-11-29T15:45:24.297Z","timeoutMs":10000,"binary":false,"request":{"url":"http://127.0.0.1:7917/ajax/illust/130000000","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"raw":{"status":400,"finalUrl":"http://127.0.0.1:7917/ajax/illust/130000000","redirected":false,"content-length":"0","bodyBytes":0,"first200":"","first200Hex":""},"code":{"ok":true,"status":400,"errorKind":null,"redirectedOffDomain":false,"outcome":"http_400","classification":"Error: unknown_outcome:http_400"}}
{"id":"Y-A-N1","utc":"2026-11-29T15:45:25.425Z","timeoutMs":10000,"binary":false,"request":{"url":"http://seq946-y-a.invalid/post.json?tags=id%3A1000000&limit=1","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: getaddrinfo ENOTFOUND seq946-y-a.invalid","code":"ENOTFOUND","syscall":"getaddrinfo"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-A-N2","utc":"2026-11-29T15:45:27.637Z","timeoutMs":10000,"binary":false,"request":{"url":"http://127.0.0.1:7917/post.json?tags=id%3A1000000&limit=1","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"raw":{"status":400,"finalUrl":"http://127.0.0.1:7917/post.json?tags=id%3A1000000&limit=1","redirected":false,"content-length":"0","bodyBytes":0,"first200":"","first200Hex":""},"code":{"ok":true,"status":400,"errorKind":null,"redirectedOffDomain":false,"outcome":"http_400","classification":"Error: unknown_outcome:http_400"}}
{"id":"D-A-N1","utc":"2026-11-29T15:45:28.751Z","timeoutMs":10000,"binary":false,"request":{"url":"http://seq946-d-a.invalid/posts/8000000.json","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: getaddrinfo ENOTFOUND seq946-d-a.invalid","code":"ENOTFOUND","syscall":"getaddrinfo"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"D-A-N2","utc":"2026-11-29T15:45:30.938Z","timeoutMs":10000,"binary":false,"request":{"url":"http://127.0.0.1:7917/posts/8000000.json","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"raw":{"status":400,"finalUrl":"http://127.0.0.1:7917/posts/8000000.json","redirected":false,"content-length":"0","bodyBytes":0,"first200":"","first200Hex":""},"code":{"ok":true,"status":400,"errorKind":null,"redirectedOffDomain":false,"outcome":"http_400","classification":"Error: unknown_outcome:http_400"}}
{"id":"P-I-N1","utc":"2026-11-29T15:45:32.043Z","timeoutMs":10000,"binary":true,"request":{"url":"http://seq946-p-i.invalid/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg","headers":{"referer":"https://www.pixiv.net/","user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: getaddrinfo ENOTFOUND seq946-p-i.invalid","code":"ENOTFOUND","syscall":"getaddrinfo"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"P-I-N2","utc":"2026-11-29T15:45:33.175Z","timeoutMs":10000,"binary":true,"request":{"url":"http://127.0.0.1:7917/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg","headers":{"referer":"https://www.pixiv.net/","user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"raw":{"status":400,"finalUrl":"http://127.0.0.1:7917/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg","redirected":false,"content-length":"0","bodyBytes":0,"first200":"","first200Hex":""},"code":{"ok":true,"status":400,"errorKind":null,"redirectedOffDomain":false,"outcome":"http_400","classification":"Error: unknown_outcome:http_400"}}
{"id":"Y-I-N1","utc":"2026-11-29T15:45:34.279Z","timeoutMs":10000,"binary":true,"request":{"url":"http://seq946-y-i.invalid/image/00000000000000000000000000000000/yande.re%201000000.jpg","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: getaddrinfo ENOTFOUND seq946-y-i.invalid","code":"ENOTFOUND","syscall":"getaddrinfo"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-I-N2","utc":"2026-11-29T15:45:35.466Z","timeoutMs":10000,"binary":true,"request":{"url":"http://127.0.0.1:7917/image/00000000000000000000000000000000/yande.re%201000000.jpg","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"raw":{"status":400,"finalUrl":"http://127.0.0.1:7917/image/00000000000000000000000000000000/yande.re%201000000.jpg","redirected":false,"content-length":"0","bodyBytes":0,"first200":"","first200Hex":""},"code":{"ok":true,"status":400,"errorKind":null,"redirectedOffDomain":false,"outcome":"http_400","classification":"Error: unknown_outcome:http_400"}}
{"id":"D-I-N1","utc":"2026-11-29T15:45:36.582Z","timeoutMs":10000,"binary":true,"request":{"url":"http://seq946-d-i.invalid/original/00/00/00000000000000000000000000000000.jpg","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: getaddrinfo ENOTFOUND seq946-d-i.invalid","code":"ENOTFOUND","syscall":"getaddrinfo"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"D-I-N2","utc":"2026-11-29T15:45:37.761Z","timeoutMs":10000,"binary":true,"request":{"url":"http://127.0.0.1:7917/original/00/00/00000000000000000000000000000000.jpg","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"raw":{"status":400,"finalUrl":"http://127.0.0.1:7917/original/00/00/00000000000000000000000000000000.jpg","redirected":false,"content-length":"0","bodyBytes":0,"first200":"","first200Hex":""},"code":{"ok":true,"status":400,"errorKind":null,"redirectedOffDomain":false,"outcome":"http_400","classification":"Error: unknown_outcome:http_400"}}
{"id":"P-AD-M","utc":"2026-11-29T15:45:38.878Z","timeoutMs":10000,"request":{"url":"https://www.pixiv.net/ajax/illust/2000000000","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect EACCES 157.240.10.41:443","code":"EACCES","syscall":"connect"},"result":{"ok":false,"outcome":"connection","illust":null}}
{"id":"Y-AD-M","utc":"2026-11-29T15:45:40.006Z","timeoutMs":10000,"request":{"url":"https://yande.re/post.json?tags=id%3A2000000000&limit=1","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect EACCES 108.160.169.186:443","code":"EACCES","syscall":"connect"},"result":{"ok":false,"outcome":"connection","works":[]}}
{"id":"D-AD-M","utc":"2026-11-29T15:45:41.117Z","timeoutMs":10000,"request":{"url":"https://danbooru.donmai.us/posts.json?tags=id%3A2000000000&limit=1","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect EACCES 31.13.94.41:443","code":"EACCES","syscall":"connect"},"result":{"ok":false,"outcome":"connection","works":[]}}
{"id":"P-A-N3","utc":"2026-11-29T15:46:12.644Z","timeoutMs":10000,"binary":false,"request":{"url":"http://127.0.0.1:49163/ajax/illust/130000000","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect ECONNREFUSED 127.0.0.1:49163","code":"ECONNREFUSED","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-A-N3","utc":"2026-11-29T15:46:13.772Z","timeoutMs":10000,"binary":false,"request":{"url":"http://127.0.0.1:49163/post.json?tags=id%3A1000000&limit=1","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect ECONNREFUSED 127.0.0.1:49163","code":"ECONNREFUSED","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"D-A-N3","utc":"2026-11-29T15:46:14.884Z","timeoutMs":10000,"binary":false,"request":{"url":"http://127.0.0.1:49163/posts/8000000.json","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect ECONNREFUSED 127.0.0.1:49163","code":"ECONNREFUSED","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"P-I-N3","utc":"2026-11-29T15:46:15.988Z","timeoutMs":10000,"binary":true,"request":{"url":"http://127.0.0.1:49163/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg","headers":{"referer":"https://www.pixiv.net/","user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect ECONNREFUSED 127.0.0.1:49163","code":"ECONNREFUSED","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-I-N3","utc":"2026-11-29T15:46:17.103Z","timeoutMs":10000,"binary":true,"request":{"url":"http://127.0.0.1:49163/image/00000000000000000000000000000000/yande.re%201000000.jpg","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect ECONNREFUSED 127.0.0.1:49163","code":"ECONNREFUSED","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"D-I-N3","utc":"2026-11-29T15:46:18.216Z","timeoutMs":10000,"binary":true,"request":{"url":"http://127.0.0.1:49163/original/00/00/00000000000000000000000000000000.jpg","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect ECONNREFUSED 127.0.0.1:49163","code":"ECONNREFUSED","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"P-I-E","utc":"2026-11-29T15:46:19.320Z","timeoutMs":10000,"binary":true,"request":{"url":"https://i.pximg.net/img-original/img/2025/01/01/00/00/00/130000000_p0.jpg","headers":{"referer":"https://www.pixiv.net/","user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect EACCES 128.242.245.157:443","code":"EACCES","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-I-E","utc":"2026-11-29T15:46:27.512Z","timeoutMs":10000,"binary":true,"request":{"url":"https://files.yande.re/image/00000000000000000000000000000000/yande.re%201000000.jpg","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"AbortError: This operation was aborted","code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}
{"id":"D-I-E","utc":"2026-11-29T15:46:38.636Z","timeoutMs":10000,"binary":true,"request":{"url":"https://cdn.donmai.us/original/00/00/00000000000000000000000000000000.jpg","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"AggregateError","code":"EACCES"},"errors":["Error: connect EACCES 172.67.70.99:443","Error: connect EACCES 104.26.11.39:443","Error: connect EACCES 104.26.10.39:443"],"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"P-I-M","utc":"2026-11-29T15:46:39.756Z","timeoutMs":10000,"binary":true,"request":{"url":"https://i.pximg.net/img-original/img/2025/01/01/00/00/00/2000000000_p0.jpg","headers":{"referer":"https://www.pixiv.net/","user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"Error: connect EACCES 128.242.245.157:443","code":"EACCES","syscall":"connect"},"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"Y-I-M","utc":"2026-11-29T15:46:40.873Z","timeoutMs":10000,"binary":true,"request":{"url":"https://files.yande.re/image/ffffffffffffffffffffffffffffffff/yande.re%202000000000.jpg","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"AbortError: This operation was aborted","code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}
{"id":"D-I-M","utc":"2026-11-29T15:46:51.987Z","timeoutMs":10000,"binary":true,"request":{"url":"https://cdn.donmai.us/original/ff/ff/ffffffffffffffffffffffffffffffff.jpg","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"TypeError: fetch failed","cause":{"message":"AggregateError","code":"EACCES"},"errors":["Error: connect EACCES 172.67.70.99:443","Error: connect EACCES 104.26.11.39:443","Error: connect EACCES 104.26.10.39:443"],"code":{"ok":false,"status":0,"errorKind":"connection","redirectedOffDomain":false,"outcome":"connection","classification":"temporary"}}
{"id":"LOCAL-N4","utc":"2026-11-29T15:46:53.105Z","timeoutMs":1200,"binary":false,"request":{"url":"http://127.0.0.1:10837/seq946-timeout","headers":{"user-agent":"R275-seq946-public-probe/1.0"},"redirect":"follow"},"transportError":"AbortError: This operation was aborted","code":{"ok":false,"status":0,"errorKind":"timeout","redirectedOffDomain":false,"outcome":"timeout","classification":"temporary"}}

```

### 4.3 本地监听、curl 与分类器复核

```powershell
node --version
git rev-parse --short HEAD
git status --porcelain=v1 -- src/server/platform/http-get.js src/server/platform/failure.js src/server/platform/adapters/pixiv.js src/server/platform/adapters/yandere.js src/server/platform/adapters/danbooru.js
netstat -ano -p TCP | Select-String 'LISTENING' | Select-String ':(7917|49163|59171|61946)\s'
```

```text
v24.21.0
797ed3b

  TCP    127.0.0.1:7917         0.0.0.0:0              LISTENING       12388
```

```powershell
curl.exe --disable --noproxy '*' --silent --show-error --connect-timeout 5 --max-time 10 --retry 0 --user-agent 'R275-seq946-public-probe/1.0' --dump-header - --write-out '\nhttp_code=%{http_code} size_download=%{size_download}\n' 'https://danbooru.donmai.us/posts/2000000000.json'
'curl_exit=' + $LASTEXITCODE
```

```text
curl: (7) Failed to connect to danbooru.donmai.us port 443 after 1066 ms: Could not connect to server

http_code=000 size_download=0
curl_exit=7
```

另用 curl 复核 P-A-E。命令未发送 Referer，连接时限 4 秒，总时限 8 秒。

```powershell
@'
import { spawnSync } from 'node:child_process';
const url = 'https://www.pixiv.net/ajax/illust/130000000';
const args = ['-q', '--noproxy', '*', '--connect-timeout', '4', '--max-time', '8',
  '--user-agent', 'R275-seq946-public-probe/1.0', '--silent', '--show-error',
  '--dump-header', '-', '--output', '-', url];
const result = spawnSync('curl.exe', args, { maxBuffer: 2 * 1024 * 1024 });
const separator = result.stdout?.indexOf('\r\n\r\n') ?? -1;
const headers = separator < 0 ? [] : result.stdout.subarray(0, separator).toString().split('\r\n')
  .filter(line => /^(HTTP\/|content-type:|content-length:|retry-after:|cf-mitigated:)/i.test(line));
const body = separator < 0 ? Buffer.alloc(0) : result.stdout.subarray(separator + 4);
console.log(JSON.stringify({ utc: new Date(), url, exit: result.status, stderr: result.stderr?.toString().trim(),
  headers, bodyBytes: body.length, first200: body.subarray(0, 200).toString(), spawnError: result.error?.message }));
'@ | node --input-type=module
```

```json
{"utc":"2026-11-29T15:47:41.945Z","url":"https://www.pixiv.net/ajax/illust/130000000","exit":7,"stderr":"curl: (7) Failed to connect to www.pixiv.net port 443 after 55 ms: Could not connect to server","headers":[],"bodyBytes":0,"first200":""}
```

分类器的独立输入对照在本地运行，未发送 HTTP。

```powershell
@'

import { classifyOutcome } from './src/server/platform/failure.js';
for (const outcome of ['connection','timeout','http_403','http_404','ok','source_confirmed_deleted']) {
  try { console.log(outcome + ' => ' + classifyOutcome(outcome)); }
  catch (error) { console.log(outcome + ' => ' + String(error)); }
}
'@ | node --input-type=module -
```

```text
connection => temporary
timeout => temporary
http_403 => temporary
http_404 => Error: unknown_outcome:http_404
ok => Error: unknown_outcome:ok
source_confirmed_deleted => permanent
```

### 4.4 公开网页取证工具的打开项

本次调用为 `web.run` 的 `open`，三个不同站名各一个 URL。工具未提供可核对的 UA、Referer、超时、状态、响应头或正文。以下是工具报错，省略界面标记。

```json
{
  "open": [
    {"ref_id":"https://www.pixiv.net/ajax/illust/130000000"},
    {"ref_id":"https://yande.re/post.json?tags=id%3A1000000&limit=1"},
    {"ref_id":"https://danbooru.donmai.us/posts/8000000.json"}
  ],
  "response_length":"short"
}
```

```text
Internal Error ()
[wordlim: 200] Source: open({"ref_id":"https://www.pixiv.net/ajax/illust/130000000","lineno":null}); 
URL https://www.pixiv.net/ajax/illust/130000000 cannot be opened (non-retryable error)

Internal Error ()
[wordlim: 200] Source: open({"ref_id":"https://yande.re/post.json?tags=id%3A1000000&limit=1","lineno":null}); 
URL https://yande.re/post.json?limit=1&tags=id%3A1000000 is not accessible via this tool.

Internal Error ()
[wordlim: 200] Source: open({"ref_id":"https://danbooru.donmai.us/posts/8000000.json","lineno":null}); 
URL https://danbooru.donmai.us/posts/8000000.json cannot be opened (non-retryable error)
```

P_SIGNAL_PROBE_END: 可判据清单 2 条；不可判据 6 条
~~~~~~~

</details>

P_SIGNAL_PROBE_END: 可判据清单 3 条；不可判据 7 条
