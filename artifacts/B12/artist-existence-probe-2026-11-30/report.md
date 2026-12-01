# P / Y / D 画师存在性与网络故障实测

2026-11-30 00:53–00:55（UTC+8）。用公开 GET、无 Cookie、无账号、无 Token。P 使用给定 UID，Y/D 的存活名字取自各站公开画师列表，缺失对照使用 `zz_seq946_artist_absent_91b10f7ad2`。同站对照使用同一出口。网络故障对照用同一个存活 URL，代理改为未监听的本机 49163。

## 站点结果

| 站点 / 出口 | 查询面 | 存在对照 | 缺失对照 | 网络故障对照 |
|---|---|---|---|---|
| P / 7912 | `/ajax/user/<uid>?full=1` | `18026` → 200，`error:false`，`body.userId:"18026"` | `180266666666` → 404，专属 JSON 见下文 | 存活 UID 同 URL 经 49163 → `ECONNREFUSED`，`status:0, errorKind:"connection"` |
| Y / 8377 | `/artist.json?name=<名字>` | `$ami` → 200，数组 3 条，包含精确名字 `$ami`（ID `55774`） | 随机缺失名 → 200，完整正文 `[]` | 存活名字同 URL 经 49163 → `ECONNREFUSED`，`status:0, errorKind:"connection"` |
| D / 7907 | `/artists.json?search[name]=<名字>` | `feofandik` → 200，数组 1 条，名字匹配（ID `710115`） | 随机缺失名 → 200，完整正文 `[]` | 存活名字同 URL 经 49163 → `ECONNREFUSED`，`status:0, errorKind:"connection"` |

P 缺失 UID 的 87 字节正文原文：

```json
{"error":true,"message":"User has left pixiv or the user ID does not exist.","body":[]}
```

P 用户提供的两个页面均先 302 到同站 `/en/users/`，最终分别为 200 和 404。作为路由对照，匿名请求 `/ajax/user/18026/profile` 与 `/ajax/user/180266666666/profile` 均为 404、`error:true`、`"message":"Couldn't find requested page"`。因此这个路由的 404 连同通用错误 JSON 都可以出现在活 UID 上。此次没有测试带登录凭据的行为。

Y 前缀对照 `?name=%24am` 返回和 `?name=%24ami` 相同的三条记录，其中没有精确名字 `$am`。当前 `fetchArtist('$am')` 返回 `{"ok":true,"outcome":"ok","artist":{"id":"55774","name":"$ami"}}`。将第一条搜索结果直接当成目标会误认画师。若查询的是指定名字，应检查返回的名字是否精确匹配。结果只支持判断本次查询的名字有无匹配记录。

D 对同一个已证实存在的 `feofandik`，使用相同的 7907 出口时也实际收到一次 `403`、`Content-Type: text/html` 和 `cf-mitigated: challenge`。缺失名字的重复观测也出现同样的挑战。挑战响应表明访问被拦，对画师是否存在没有判定力。

## 现有代码输出

三站断线样本直接运行 `httpGet`、`outcomeFromResponse`、`classifyOutcome` 均得到 `status:0 → connection → temporary`。若收到完整响应，当前通用映射对 P 的业务 404 只给出 `http_404`，继续分类会抛 `unknown_outcome:http_404`。Y/D 的 `200 []` 在通用层为 `ok`，应由站点查询解释空数组。

| 适配器 | 匹配 | 查无记录 | 网络失败／拦截 |
|---|---|---|---|
| `yandere.fetchArtist` | `ok:true, outcome:"ok", artist:{id:"55774", name:"$ami"}` | `ok:true, outcome:"ok", artist:null` | 同一存活名字断线 → `ok:false, outcome:"connection", artist:null` |
| `danbooru.fetchArtist` | 回放已捕获的完整 200 JSON → `ok:true, outcome:"ok", artist:{id:"710115",name:"feofandik"}` | 回放已捕获的完整 `200 []` → `ok:true, outcome:"ok", artist:null` | 实网挑战 → `ok:false,outcome:"http_403",artist:null`；断线 → `ok:false,outcome:"connection",artist:null` |
| `pixiv.fetchProfileAll`（作品目录） | `18026` → `ok:true,outcome:"ok",illustIds:[]` | `180266666666` → `ok:false,outcome:"http_404",illustIds:[]` | 同一存活 UID 断线 → `ok:false,outcome:"connection",illustIds:[]` |

P 存活 UID 的目录响应实际含 `body.illusts`，该字段下有 526 个键，未出现 `body.illustIds`。现有适配器读取后者，实测输出空数组。目录数组为空无法证明画师不存在。

## 判定顺序

1. 连接失败、超时、读体异常或收到挑战／权限／限流响应时，返回「暂时无法判断」，保留既有画师状态。Y/D 的 `artist:null` 同时出现在 `ok:true` 和 `ok:false`，调用方必须先检查请求结果。
2. 收到正确端点的完整预期正文后，P 以目标 `userId` 精确匹配确认存在，以实测的画师专属 404 正文确认该 UID 当前查无账户。Y/D 以名字精确匹配确认该站有对应记录，以有效的 `200 []` 确认本次名字查询无匹配。
3. 有相似名字却缺目标、使用了通用错误路由、或需要判断历史账户是否被注销时，按各自证据范围记录。本轮验证的是本次公开查询的存在性。

## 命令与输出

```powershell
$artist946 = 'artifacts/B12/artist-existence-probe-2026-11-30/probe.mjs'
node $artist946
node $artist946 follow-y
node $artist946 replay-d
node $artist946 prefix-y
```

[逐条终端原始输出](./output.jsonl) 含实际 URL、端口、时间、响应头和正文前 200 字节、代码输出，以及连接或 HTTP 跳转诊断。D 离线回放调用真实适配器及解析路径，输入为此前同端点捕获的完整 200 正文，未新增出网请求。源码与用例未改动。
