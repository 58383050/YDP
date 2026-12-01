# B12 seq 946 指定作品对照复测

2026-11-30 00:23–00:25（UTC+8）。使用用户指定的六个作品 ID。同站存活与缺失组使用同一出口，分别测作品页和精确 ID API。原图取 API 给出的原始 URL。Pixiv 的 `1107960` 链接去掉尾部空白，原图请求带 `Referer: https://www.pixiv.net/`。共 19 次探针调用，含站内跳转共记录 21 个匿名 GET 尝试，最短探针间隔 1101 ms。

| 站 / 出口 | 存活作品 | 缺失作品 | 存活原图 |
|---|---|---|---|
| Y / 8377 | `1269488` 页面 200，API 200、1 条、`id:1269488`、`status:"active"` | `12694888888` 页面 404，标题 `Not Found (404)`；API 200，完整正文 `[]`（2 B） | 第一次收到 200 头，12 秒内正文未读完。原出口把时限提到 45 秒复测，约 39 秒读完 JPEG，10,362,929 B。 |
| D / 7907 | `12170601` 页面 200，API 200、`id:12170601`、`is_deleted:false` | `121706011` 页面 404，标题 `Error: ActiveRecord::RecordNotFound \| Danbooru`；API 404、`"error":"ActiveRecord::RecordNotFound"`、`"message":"That record was not found."` | 200，JPEG，1,954,577 B。 |
| P / 7912 | `1107960` 页面 302 到站内语言路径后 200，API 200、`error:false`、`illustId:"1107960"` | `110796015` 页面 302 到站内语言路径后 404；API 404，完整正文 `{"error":true,"message":"","body":[]}`（37 B） | 200，JPEG，111,394 B。 |

三个缺失 API 都没有提供原图 URL。原图获取结果只记录三个存活样本。

## 网络对照与代码结果

对三个**同样的存活 API URL**，将出口替换为本机未监听的 49163，每站执行一次。原始错误均为 `connect ECONNREFUSED 127.0.0.1:49163`。诊断只有连接错误，没有收到 HTTP 响应头。

| 样本 | `httpGet.ok` | `status` | `errorKind` | `outcomeFromResponse` | `classifyOutcome` |
|---|---|---:|---|---|---|
| Y / D / P 存活 API 经 49163 | false | 0 | connection | connection | temporary |
| Y 存活原图第一次，已收响应头 | false | 200 | timeout | timeout | temporary |
| Y 存活原图复测，完整读完 | true | 200 | null | ok | 抛 `unknown_outcome:ok` |
| Y 缺失 API，完整正文 `[]` | true | 200 | null | ok | 抛 `unknown_outcome:ok` |
| D / P 缺失 API，完整 JSON | true | 404 | null | http_404 | 抛 `unknown_outcome:http_404` |

所有请求的 `redirectedOffDomain` 实测为 false。Y 第一次下载的响应头已声明 `Content-Type: image/jpeg` 和 `Content-Length: 10362929`，诊断为 `AbortError: This operation was aborted`。复测收到同样的声明长度，读完 10,362,929 B，头 16 B 为 `ffd8ffe000104a464946000101000001`。D 和 P 原图的首 16 B 分别为 `ffd8ffe000104a464946000101000001` 和 `ffd8ffe000104a464946000102010100`。

## 如何判定

1. **先看 `errorKind`。** `connection`、`timeout` 或 `read_failed` 表示请求或读体出错。即使 HTTP 状态已经是 200，仍按暂时失败处理。Y 同一张原图已经实测到这种情况，三个存活 ID 的拒绝连接对照也均验证了这一点。
2. **读完整后看站点的精确 ID API 和正文。** Y 看 `200 []`，D 看 `404 + ActiveRecord::RecordNotFound`，P 看 `404 + {"error":true,"message":"","body":[]}`。作品页 404 和同期同口存活样本 200 提供交叉证据。三组结果支持「本次公开查询找不到该 ID」。
3. **保留未知和永久两层。** 403、限流、意外 HTML 或跨域跳转都缺乏上述专用证据。对生产数据标记永久删除仍需走现有 R-05 确认门。本轮未验证这些 ID 曾存在、其历史原图 URL 或永久删除时点。

当前仓库分类器能直接分类网络故障。Y 的空数组，以及 D/P 的业务 404，都仍需以站点正文语义判定。HTTP 状态或 `httpGet.ok` 单列无法完成区分。

## 复核入口

从仓库根执行：

```powershell
node 'artifacts/B12/seq-946-user-pairs-2026-11-30/probe.mjs'
node 'artifacts/B12/seq-946-user-pairs-2026-11-30/probe.mjs' retry-images
```

[output.jsonl](./output.jsonl) 是逐请求原始终端输出，含目标 URL、端口、Referer、状态和响应头、正文前 200 B 或图片首 16 B、字节数及原始连接错误。首轮时限为 12 秒，续跑只对已收到 200 头但读体失败的原图追加一次 45 秒复测。留存版脚本会在后续输出明确写出时限。脚本为 [probe.mjs](./probe.mjs)。
