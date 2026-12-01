# B12 seq 946 各站作品缺失与网络错误实测

2026-11-30 00:05:59–00:11:08（UTC+8）。范围按测试矩阵点名的 Pixiv（P）、Yande.re（Y）、Danbooru（D）三站执行，共 24 格。背景提到四站，未给第四站的端点、样本或出口。实测使用匿名公开 GET。60 次请求含端口探测和本机故障对照。上一请求结束到下一请求开始的最短间隔为 1100 ms。代理 CONNECT 与最终站点响应分列。所有发送到 Pixiv 原图域的请求均带 `Referer: https://www.pixiv.net/`。

**结论**　三个站的 API 都取得了能与传输故障区分的缺失响应。没有任何一条单次匿名响应证明作品曾存在且已永久删除。三站都取得了存活作品的原图。指定缺失 ID 无从取得真实历史原图 URL，单独测了同 CDN 的对象路径对照。

## 出口资格

P 在每个候选口匿名请求 `/ranking.php?mode=daily&content=illust&format=json` 一次。资格为正常读完 HTTP 200 榜单 JSON，实际选用前四个合格口。资格只覆盖本次点测，后续逐请求记录实际失败。

| 端口 | 端口探测结果 | 本轮用途 |
|---|---|---|
| 7911 | CONNECT 200，curl 35，TLS 握手失败 | 排除 |
| 7912、7913、7915、7916 | HTTP 200，均从榜单取得 `152526309` | P 选用 |
| 7914、7917 | CONNECT 200，curl 28，约 5 秒超时 | 排除 |
| 7918 | HTTP 200，榜单有效 | 达到四口上限，未用于后续请求 |
| 8377 | HTTP 200，Y 列表返回 5 条，选 `1273359` | Y |
| 7907 | HTTP 200，D 列表返回 5 条，选 `12655658` | D |
| 49163 | 本机监听检查无结果，运行请求后收到 `ECONNREFUSED` | 本机连接失败对照 |

## 实测矩阵

各格给出实际端口、状态、正文要点和判定。第四列用的是同一套站点无关的传输对照，API 与图片格分别引用该站出口的结果。实际命令、Referer、完整已采响应头和字节摘录按样本名见附录及原始日志。`—` 表示未收到站点 HTTP 响应。

| 站 × 取数面 | 存在 | 不存在／已删除 | 私有／受限 | 网络错误 |
|---|---|---|---|---|
| P API | **7912 · 200**，`error:false`、`illustId:"152526309"`。榜单取样，作品可见。 | **110796015** 先在 **7912 · —** 超时，**7916 · 404**。**120000000** 先在 **7913 · —** 超时，**7916 · 404**。**135000000** 在 **7915 · 404**，另一轮同口曾 TLS reset。三次 404 正文一致，`{"error":true,"message":"","body":[]}`。正确端点未提供该作品。 | **无法构造**。没有可独立确认的私有或受限作品 ID、匿名与获准访问的配对样本。 | **7912 · —**，`xxx.invalid` 经隧道后 TLS 失败。**直连回环 · —**，49163 拒绝连接，9583 超时。均为传输故障。 |
| P 原图 | **7912 · 200**，PNG，`89504e470d0a1a0a0000000d49484452`，3,234,855 B。原图可取得。 | **无法构造指定 ID 的真实原图请求**。API 未给历史原图 URL。额外同 CDN 改文件名对照 **7912 · 404**，HTML `404 Not Found`，只证明该 URL 未返回对象。 | **无法构造**。缺独立确认的受限作品和真实原图 URL。 | 同 P API 网络对照，**7912 · —**；回环 49163、9583 均无 HTTP。 |
| Y API | **8377 · 200**，数组 1 条，`id:1273359`。列表取样，作品可见。 | **8377 · 200**，`999999999` 精确 ID 查询返回完整正文 `[]`。本次匿名查询无记录。 | **无法构造**。未取得独立确认的权限受限 ID 或配对访问结果。 | **8377 · —**，`xxx.invalid` 经隧道后 TLS 失败。**直连回环 · —**，49163 拒绝连接，9583 超时。均为传输故障。 |
| Y 原图 | **8377 · 200**，JPEG，`ffd8ffe000104a464946000101000001`，924,121 B。原图可取得。 | **无法构造指定 ID 的真实原图请求**。API 为 `[]`。额外保留存活对象 hash、只改尾部文件名得到 **8377 · 200**，图片头和长度与存活原图一致。改对象 hash 的对照先超时，随后 **8377 · 404**，HTML `404 Not Found`。两次对照只说明对象路径行为。 | **无法构造**。缺独立确认的受限作品和真实原图 URL。 | 同 Y API 网络对照，**8377 · —**；回环 49163、9583 均无 HTTP。 |
| D API | **7907 · 200**，`id:12655658`、`is_deleted:false`，有 `file_url`。列表取样，作品可见。 | **7907 · 404**，`2000000000` 单作品端点返回 `ActiveRecord::RecordNotFound`、`That record was not found.`。同 ID 列表端点 **7907 · 200**，正文 `[]`。本次匿名查询无记录。 | **7907 · 200**。从 `is:banned` 列表取 `12654295`，单作品 JSON 确认 `is_banned:true`、`is_deleted:false`，省略 `file_url`。作品记录存在，原图地址未公开提供。 | **7907 · —**，`xxx.invalid` 经隧道后 TLS 失败。**直连回环 · —**，49163 拒绝连接，9583 超时。均为传输故障。 |
| D 原图 | **7907 · 200**，JPEG，`ffd8ffe000104a464946000101000001`，171,949 B。Node 复测同 URL 曾 TLS reset。 | **无法构造指定 ID 的真实原图请求**。API 未给历史原图 URL。额外同 CDN 改对象路径对照 **7907 · 404**，HTML `404 Not Found`，只证明该 URL 未返回对象。 | **无法构造**。已证实受限的 `12654295` 在匿名 API 响应中省略原图 URL。 | 同 D API 网络对照，**7907 · —**；回环 49163、9583 均无 HTTP。 |

## 四问

### 1. 各站「不存在」和「网络错误」能区分吗？

**三个 API 的本次样本可以区分。** 使用站点 HTTP 状态、正文和连接错误三列。P 的正确详情端点返回 404 和 Pixiv 错误 JSON，Y 的精确 ID 查询返回 200 和 `[]`，D 的详情端点返回 404 和 `ActiveRecord::RecordNotFound`。网络样本没有站点 HTTP 状态，仓库返回 `status:0` 与 `connection` 或 `timeout`。P 的 `110796015` 同一 ID 实际出现过超时、站点 404、TLS reset，须按每次响应分类。三站图片面都能区分对象级 HTTP 404 与传输失败。图片回包无法单独判作品级不存在。

### 2. 404 是否只在作品不存在时出现？

**否。** P 的活 ID `152526309` 在正确详情端点返回 200。在同 ID 的路径后加 `/seq-946-no-such-route`，同口 7912 返回 404 和 `error:true`，正文消息为「リクエストされたページが見つかりませんでした」。三个 CDN 的改路径或改对象键对照也实测 404。网络故障对照没有站点 HTTP 状态，因此本轮无网络故障或反爬返回 404 的实例。

### 3. 是否出现 HTTP 200 但正文表示不存在？

**有。** Y `/post.json?tags=id%3A999999999&limit=1` 和 D `/posts.json?tags=id%3A2000000000&limit=1` 均返回 HTTP 200，完整正文原文都是 `[]`（2 B）。它表示列表未查得该 ID。P 的三个指定 ID 均实测到 404，未观察到 P 详情以 HTTP 200 表达缺失。Y、D 另试公开的删除列表筛选，均在 CONNECT 200 后超时，未取得有明确历史删除标记的样本。

### 4. 403 是作品受限还是反爬拦截？

**本轮无法凭 403 区分。** 未捕获站点 HTTP 403 或带挑战标记的响应。D 的已验证受限作品回的是 HTTP 200，判受限的证据来自端点正文 `is_banned:true`、`is_deleted:false` 与缺失 `file_url`。同一站的 200 和 404 均出现 `server: cloudflare`。独立给仓库函数传入 403，实际输出 `http_403 → temporary`，只验证了分类器。要验证 403 的成因，还缺明确权限受限作品的 403 与确切挑战响应的对照。

## 仓库代码层对照

执行 Node v24.21.0，工作树 HEAD `797ed3b`。下表为真实函数输出的摘录。所有 `httpGet` 样本实测 `redirectedOffDomain:false`。`ok:true` 在这里表示成功读完 HTTP 响应，404 也可得到该值。最后一列是将同一次输出的 outcome 直接传给 `classifyOutcome` 得到的结果。

| `httpGet` 样本 | 实际端口 | `ok / status / errorKind` | `outcomeFromResponse` | `classifyOutcome` |
|---|---:|---|---|---|
| P、Y、D 存活 API | 7912、8377、7907 | true / 200 / null | ok | 抛 `unknown_outcome:ok` |
| P `110796015` 和 `120000000` | 7916 | true / 404 / null | http_404 | 抛 `unknown_outcome:http_404` |
| P `135000000`（Node 直调轮） | 7915 | false / 0 / connection | connection | temporary |
| Y `999999999`，完整正文 `[]` | 8377 | true / 200 / null | ok | 抛 `unknown_outcome:ok` |
| D `2000000000` 单作品端点 | 7907 | true / 404 / null | http_404 | 抛 `unknown_outcome:http_404` |
| D `12654295` 已确认受限 | 7907 | true / 200 / null | ok | 抛 `unknown_outcome:ok` |
| P、Y 存活原图 | 7912、8377 | true / 200 / null | ok | 抛 `unknown_outcome:ok` |
| D 存活原图（Node 复测轮） | 7907 | false / 0 / connection | connection | temporary |
| P、Y、D 原图对象路径对照 | 7912、8377、7907 | true / 404 / null | http_404 | 抛 `unknown_outcome:http_404` |
| `xxx.invalid` 的 Node 对照 | 7912、7907 | false / 0 / connection | connection | temporary |
| `127.0.0.1:49163` | 本机回环 | false / 0 / connection | connection | temporary |
| `127.0.0.1:9583` 无响应 | 本机回环 | false / 0 / timeout | timeout | temporary |

| 适配器 | 输入与端口 | 实际输出 |
|---|---|---|
| `pixiv.fetchIllust` | `110796015`，7916 | `{"ok":false,"outcome":"connection","illust":null}`，诊断 `ECONNRESET` |
| `pixiv.fetchIllust` | `120000000`，7916；`135000000`，7915 | 两次均 `{"ok":false,"outcome":"http_404","illust":null}` |
| `yandere.fetchPosts` | `tags=id:999999999&limit=1`，8377 | `{"ok":true,"outcome":"ok","works":[]}` |
| `danbooru.fetchPosts` | 实网 `tags=id:2000000000&limit=1`，7907 | `{"ok":false,"outcome":"connection","works":[]}`，诊断 `ECONNRESET` |
| `danbooru.fetchPosts` | 离线回放同列表端点在 7907 捕获的完整 `200 []`，0 次出网 | `{"ok":true,"outcome":"ok","works":[]}` |

D 适配器公开方法使用列表端点，D 单作品端点 404 由上表的真实 `httpGet` 调用取得。Y/D 适配器的注入仅发生在探针进程。实网时用 Undici 全局 dispatcher，诊断的 CONNECT 实证出口。D 离线回放只在探针进程替换 `fetch`，实际执行适配器、`httpGet` 和解析逻辑，原始输入为实测完整的两字节正文。

本地直接调用另得 `classifyOutcome('source_confirmed_deleted') → permanent`，以及 `outcomeFromResponse({status:403,headers:{}}) → http_403 → temporary`。两条都是独立函数对照，无额外网络请求。本轮站点响应无一产生 `source_confirmed_deleted`。

## 命令与原始输出附录

- [wire.jsonl](./wire.jsonl) 保留每次 curl 的完整 argv、时间、出口、Referer、curl 退出码和原始 stderr、站点及 CONNECT 状态、响应头、实际字节数、文本前 200 B 或图片首 16 B。响应中的 `Set-Cookie` 和 `Proxy-Authenticate` 值按原位置遮盖。
- [code.jsonl](./code.jsonl) 保留每次 Node 的命令、目标和出口，仓库函数实际输出及 Undici 诊断。P `110796015`、`120000000` 与 Y 改 hash 对照成功收到站点响应的是 Node 轮。该轮保存了 `Content-Type` 和 `Retry-After`，没有采集可确认的 `Content-Length` 和 `Server`，以「未采」标识。总收到字节数有单独记录。
- [probe.mjs](./probe.mjs) 和 [classify.mjs](./classify.mjs) 为证据采集入口。采集器按样本名避免覆盖原记录，复跑可先将两个脚本复制到同层新的证据目录，再改用新路径。留存版诊断采集已补充对 Undici 对象形式响应头的支持，本轮实网日志保留原始采集结果。

从仓库根执行过的命令如下。原始日志的 `command`／`curlCommand` 提供每一条展开的参数。

```powershell
Get-NetTCPConnection -State Listen -LocalPort (7911..7918 + @(7907,8377,49163)) -ErrorAction SilentlyContinue
$probe946 = 'artifacts/B12/seq-946-live-probe-2026-11-30/probe.mjs'
node $probe946 ports
node $probe946 api
node $probe946 images
node $probe946 controls
node $probe946 invalid
node $probe946 additional
$classify946 = 'artifacts/B12/seq-946-live-probe-2026-11-30/classify.mjs'
node $classify946 http
node $classify946 adapters
node $classify946 local
node $classify946 replay
```

计数命令实得 `{"curlWire":35,"codeHttp":19,"liveAdapters":5,"localCurl":1,"total":60,"minGapMs":1100,"live403":0,"offDomain":0}`。P 首次端口探测落盘后，探针清理空目录报 `ERR_FS_EISDIR`，改用 `rmdirSync` 后续跑，已保存的 7911 请求计入预算，跳过重发。

### 矩阵响应头索引

`JSON` = `application/json; charset=utf-8`。`—` 在已收 HTTP 响应的行表示该响应头未返回，连接失败行表示无站点响应头。Node 序列化的空 `retryAfter` 即该头无值。「未采」表示该次日志采集范围不足，和头缺席不同。P 原图请求中的 Referer 见逐条命令日志，表中 `有` 代表 Pixiv 站点根地址。

| 样本 | 端口 / Referer | 站点 HTTP | Content-Type | Content-Length | Retry-After | Server | 收到 B |
|---|---|---:|---|---:|---|---|---:|
| P-api-live | 7912 / 无 | 200 | JSON | — | — | cloudflare | 48812 |
| P-api-missing-110796015（curl） | 7912 / 无 | — | — | — | — | — | 0 |
| P-api-missing-110796015（Node） | 7916 / 无 | 404 | JSON | 未采 | — | 未采 | 37 |
| P-api-missing-120000000（curl） | 7913 / 无 | — | — | — | — | — | 0 |
| P-api-missing-120000000（Node） | 7916 / 无 | 404 | JSON | 未采 | — | 未采 | 37 |
| P-api-missing-135000000（curl） | 7915 / 无 | 404 | JSON | 37 | — | cloudflare | 37 |
| Y-api-live | 8377 / 无 | 200 | JSON | 1648 | — | freenginx | 1648 |
| Y-api-missing-999999999 | 8377 / 无 | 200 | JSON | 2 | — | freenginx | 2 |
| D-api-live | 7907 / 无 | 200 | JSON | — | — | cloudflare | 3200 |
| D-api-missing-2000000000 | 7907 / 无 | 404 | JSON | — | — | cloudflare | 243 |
| D-list-missing | 7907 / 无 | 200 | JSON | 2 | — | cloudflare | 2 |
| P-image-live | 7912 / 有 | 200 | image/png | 3234855 | — | nginx | 3234855 |
| P-image-missing-path-control | 7912 / 有 | 404 | text/html | 58 | — | nginx | 58 |
| Y-image-live | 8377 / 无 | 200 | image/jpeg | 924121 | — | freenginx | 924121 |
| Y-image-missing-path-control（仅改文件名） | 8377 / 无 | 200 | image/jpeg | 924121 | — | freenginx | 924121 |
| Y-image-missing-key-control（Node，改 hash） | 8377 / 无 | 404 | text/html; charset=utf-8 | 未采 | — | 未采 | 153 |
| D-image-live（curl） | 7907 / 无 | 200 | image/jpeg | 171949 | — | cloudflare | 171949 |
| D-image-missing-path-control | 7907 / 无 | 404 | text/html; charset=utf-8 | 150 | — | cloudflare | 150 |
| P-api-invalid-route-control | 7912 / 无 | 404 | JSON | 169 | — | cloudflare | 169 |
| D-list-banned | 7907 / 无 | 200 | JSON | — | — | cloudflare | 1386 |
| D-api-restricted | 7907 / 无 | 200 | JSON | — | — | cloudflare | 1384 |
| P/Y/D-network-invalid | 7912、8377、7907 / 无 | — | — | — | — | — | 0 |
| local-refused、local-timeout | 本机回环 / 无 | — | — | — | — | — | 0 |

故障原文摘录：

```text
xxx.invalid curl（7912、8377、7907）：curl: (35) schannel: failed to receive handshake, SSL/TLS connection failed
xxx.invalid Node（7912、7907）：ECONNRESET: Client network socket disconnected before secure TLS connection was established
49163 curl：curl: (7) Failed to connect to 127.0.0.1 port 49163 after 2031 ms: Could not connect to server
49163 Node：connect ECONNREFUSED 127.0.0.1:49163
9583 curl：http_code=000；curl: (28) Operation timed out after 1510 milliseconds with 0 bytes received
9583 Node：AbortError: This operation was aborted
```

`xxx.invalid` 的本机代理均先发 CONNECT 200，随后握手失败。本轮客户端没有得到 `ENOTFOUND`，也没有看到代理对 DNS 失败的内部诊断。

- 可判据：5 条。P 正确详情端点的 404 加空消息错误 JSON（匿名详情缺失）；Y 精确 ID 列表 200 加 `[]`（匿名列表无记录）；D 单作品端点 404 加 `ActiveRecord::RecordNotFound`（匿名单记录未找到）；`status:0` 加连接或超时错误（本次暂时失败）；D 明确的 `is_banned:true` 加 `is_deleted:false`（记录存在且被标为受限）。其中能单独确认永久删除的有 0 条。
- 不可判据：5 条。裸 404（实测错误路由反例）；裸 200 或通用 `error:true`（需正确端点、正文结构和语义）；CDN 状态判作品永久删除（缺指定 ID 的历史原图 URL 与站点级状态）；裸 403 或 `server:cloudflare` 区分权限和挑战（缺两种有独立归因的 403 对照）；将匿名缺失直接置为永久删除（缺同一作品的已确认删除证据和 R-05 要求的健康线路同 ID 一致性证据）。
