# 全站实时速率检测与 Y 站封面瓶颈诊断记录

- **检查日期**：2026-12-25（12:54–13:03 +09:00）
- **目标进程**：本地服务 `127.0.0.1:3001`（只读采样，未重启服务）
- **数据来源**：`GET /api/dashboard/ports`（含 `x-event-ports` 实时事件流）、`.data/r275.db` 只读查询、服务端源码核查
- **关联文档**：`docs/port-throughput-runtime-diagnostics.md`、`docs/dashboard-switch-cover-slowdown-diagnostics.md`

## 1. 全站实时速率快照（近 5 分钟）

统计口径：近 5 分钟实际完成请求数 / 限速理论上限（`floor(300,000 / requestInterval)`）。全站 **0 次 HTTP 429 限流**，合计近 5 分钟完成 **4,332** 次请求（约 **14.4 次/秒**）。

| 站点 | 端口状态 | 近 5 分钟速率（实际/上限） | 均延范围 | 关键备注 |
| :--- | :--- | :--- | :--- | :--- |
| **R34** | 2 运行 | **93.8%**（563/600） | 451–506 ms | `7897` 93.7%、`8500` 94.0%，0 错 |
| **Pixiv** | 6 运行 / 2 pending | **79.3%**（890/1122，按运行端口） | 469–1,217 ms | `7917`/`7918` 为 `pending`（按全 8 端口 59.5%）；`7915`/`7916` 各出现 14/15 次 404 |
| **G** | 2 运行 | **71.0%**（1,065/1,500） | 436–556 ms | `7897` 71.1%、`8000` 70.9%，0 错 |
| **BLUESKY** | 2 运行 | **60.3%**（241/400） | 786–2,071 ms | `7897` 满载 95.5%；`8100` 偏慢 25.0%（2,071 ms） |
| **D** | 4 运行 | **39.8%**（597/1,500） | 554–2,365 ms | `9001` 偏慢 22.1%（均延 2,365 ms，累计 167 次网络错） |
| **TWITTER** | 5 运行 | **38.4%**（192/500） | 797–1,109 ms | 单口 30%–53%，近 5 分钟 0 错 |
| **BILIBILI** | 7 运行 | **36.1%**（506/1,400） | 324–2,476 ms | 均排队 13；`8200` 偏慢 25.0%（2,476 ms） |
| **ARTSTATION** | 1 运行 | **24.5%**（49/200） | 617 ms | 仅 `7897` 运行，0 错 |
| **Y** | 6 运行 | **9.7%**（219/2,250） | 946–2,256 ms | `9100` 仅 2–6 次；近 5 分钟 9–10 次网络错/超时 |
| **SKEB** | 2 运行 | **1.5%**（6/400） | 392–662 ms | `7897` 有 2 次 404 |
| **PAWOO** | 2 运行 | **1.0%**（4/400） | 685–756 ms | 低流量，0 错 |

- **空闲站点（`idle`）**：`LOFTER`、`MISSKEY`、`TUMBLR`（近 5 分钟 0 次）。
- **无数据站点（`no-data`）**：`DEVIANTART`、`WEIBO`、`NEWGROUNDS`。

### 全站 3 个明显瓶颈

1. **出口 IP `124.244.210.112` 拖慢 3 个站点**：同时绑定在 `D:9001`（2,365 ms / 22.1% / 累计 167 次网络错）、`BILIBILI:8200`（2,476 ms / 25.0% / 累计 46 次网络错）、`Y:9104`（2,256–2,274 ms / 7.7%–8.8% / 累计 45 次网络错），延迟为同站其他端口的 3–4 倍。
2. **Pixiv 两个备用端口未启用**：`7917`、`7918` 持续处于 `pending`（0 次请求）。
3. **Y 站整体吞吐仅 9.7%**：在任务积压充足、0 次 429 限流的前提下，6 个运行端口超过 70% 时间处于空转状态。

## 2. Y 站（Yande.re）速率偏低深度实测

### 2.1 排除「无任务」与「429 限流」

`.data/r275.db` 只读查询显示 Y 站存在大量待处理积压，且近 5 分钟 0 次 429：

- `crawl_task`：Y 站 **`queued = 416`**、**`running = 82`**（对照 D 站 `queued = 463`、`running = 91`）。
- `rescan_queue`：Y 站 **`queued = 644`**、**`running = 81`**（对照 D 站 `queued = 767`、`running = 89`）。
- 当目录请求真正到达端口时（例如 `9100` 连续 4 次 `catalog`），实测发包间隔在 `835–911 ms`，贴合 `800 ms` 限速配置，说明端口本身并非发不出去。

### 2.2 Y 站 vs D 站按请求类型耗时对比（同为 800 ms 限速，近 5 分钟）

| 站点 | `catalog` 目录 | `detail` 详情 | `cover` 封面图 | 端口实际忙时 / 总可用 |
| :--- | :--- | :--- | :--- | :--- |
| **Y（6 端口）** | 118 次（116 ok / 2 err，均延 1,022 ms，120.6 s） | 34 次（33 ok / 0 err，均延 1,305 ms，43.1 s） | **83 次（73 ok / 9 err，均延 4,469 ms，最长 15.6 s，366.5 s）** | **530.2 s / 1,800 s（约 29%）** |
| **D（4 端口）** | 354 次（340 ok / 11 err，均延 908 ms，318.5 s） | 178 次（173 ok / 4 err，均延 895 ms，158.3 s） | **257 次（252 ok / 5 err，均延 962 ms，最长 18.1 s，247.2 s）** | **724.0 s / 1,200 s（约 60%）** |

### 2.3 Y 站 6 端口近 5 分钟明细

| 端口 | 出口 IP | 近 5 分钟事件数 | 忙时 | 空档 `> 3s` 统计 | 错误数 | 请求构成 |
| :--- | :--- | ---: | ---: | :--- | ---: | :--- |
| `8377`（默认代理） | — | 47 | 147.0 s | 24 次（合计 252.6 s，最大 40.3 s） | 4 | `catalog=25, cover=19, detail=3` |
| `9100` | `67.159.48.146` | 6 | 5.0 s | 2 次（合计 239.1 s，**最大 234.5 s**） | 0 | `catalog=6`（**0 次 `cover`/`detail`**） |
| `9101` | `203.10.98.186` | 64 | 73.2 s | 25 次（合计 234.8 s，最大 35.6 s） | 0 | `catalog=33, cover=16, detail=15` |
| `9102` | `66.90.116.103` | 51 | 76.2 s | 25 次（合计 255.5 s，最大 40.1 s） | 0 | `catalog=31, cover=15, detail=5` |
| `9103` | `67.159.48.148` | 47 | 89.0 s | 27 次（合计 249.3 s，最大 44.9 s） | 1 | `cover=20, catalog=18, detail=9` |
| `9104` | `124.244.210.112` | 30 | 114.4 s | 19 次（合计 256.9 s，最大 43.4 s） | 5 | `catalog=17, cover=12, detail=1` |

全部 6 个端口实时 `queued = 0`；`9100` 延迟正常（均延 945 ms、0 错），但在上游请求稀疏时近 4 分钟完全空转。

## 3. 封面（`cover`）问题分层实测与代码根因

将近 5 分钟 `category = 'cover'` 事件按 `(phase | HTTP status | outcome)` 拆解后，Y 站与 D 站的差异集中在以下三层：

| 阶段 / 状态 | Y 站（近 5 分钟） | D 站对比（近 5 分钟） |
| :--- | :--- | :--- |
| **`<no-phase>`（身份发现拉原图）** | **9 次 15 s 超时**（`status=200`, `network_error`, 均延 **15,098 ms**, 135.9 s）+ **8 次成功**（均延 **6,768 ms**, 54.1 s），合计 **190.0 s** | **0 次** |
| **`display`（`sample_url` 显示图）** | 64 次成功，均延 **2,434 ms**（最长 15,247 ms，155.8 s）+ 1 次 `network_error`（12,638 ms） | 81 次成功，均延 **1,233 ms**（99.9 s）+ 2 次错误 |
| **`original`（`200` 全量下原图）** | **58 次（占原图 88%）**，均延 **1,690 ms**（最长 7,861 ms，98.0 s） | 33 次（占原图 40%），均延 **1,099 ms**（36.3 s） |
| **`original`（`206` 64 KiB Range）** | 仅 **8 次（占原图 12%）**，均延 2,491 ms（19.9 s） | **49 次（占原图 60%）**，均延 **1,069 ms**（52.4 s） |

### 代码根因定位

1. **PNG 原图动画门检查被迫全量下载整张无损原图，检查完即丢弃**
   - **`src/server/cover/fetcher.js:171-180`**：`supplyRemoteCover` 拉完 `sample_url`（`display`）后，必须再请求 `file_url`（`original`）确认原图不是动图；确认静态后返回 `display` 缩放后的 WebP，**刚下载完的原图字节直接丢弃**。
   - **`src/server/cover/fetcher.js:257`**：64 KiB 前缀探查头 `range: 'bytes=0-65535'` 仅匹配 `/\.jpe?g(?:[?#]|$)/i.test(url)`。
   - **`src/server/image/format.js:419-432`**：`classifyPartialImage` 对所有非 `image/jpeg` 直接返回 `'unknown'`。
   - **实测核对**：Y 站的**封面图本身**（`sample_url` / `preview_url`）100% 是 `.jpg`（缩放后落盘 `.data/cover` 全为 WebP），并不是拿 PNG 当封面；问题出在「下完 `sample_url` 后还要再拉一遍 `file_url` 原图做动图检查」。Y 站全站原图并非 88% 都是 PNG（最新 100 贴实测为 **78% JPG / 22% PNG**；本地库最近爬到的 30 条 Y 作品实测为 **20 张 PNG / 10 张 JPG**，单张 PNG 约 2.6–4.7 MB）。那 5 分钟出现 88%（58/66）`original` 走 `200` 全量下载，是因为当批画师作品 PNG 占比高，而 `fetcher.js:257` 的 64 KiB `Range` 只认 `.jpg`，导致凡是 PNG 原图都会整张下完再丢弃。
   - **规范依据**：按 PNG/APNG 规范，动画控制块 `acTL` **必须出现在第一个 `IDAT` 块之前**。对 PNG 读取前 64 KiB 并按块顺序扫描，只要在首个 `IDAT` 前未见 `acTL` 即可 100% 确认静态 PNG。

2. **单张封面串行 3 步网络请求，顶满 `maxPostCatalog = 8` 堵死上游目录派发**
   - **`src/server/cover/fetcher.js:201-265`**：单张 Y 封面串行执行 `detail`（`post.json?tags=id:...`，~1.3 s）→ `display`（`sample_url`，~2.43 s）→ `original`（`file_url`，~1.69 s），单张仅网络耗时即达 **5.4 秒以上**（遇慢口超时则卡 15 秒）。
   - **`src/server/crawl/engine.js:147, 298`** + **`src/server/crawl/record-pairs.js:55, 88`**：Y 站画师目录抓完即释放抓目录槽位进入 `postCatalog` 阶段，并在该阶段逐条串行 `await processRecord` → `serializePair` → `pairs.cover(ref)`。
   - **`src/server/crawl/rescan-runner.js:25, 90-91`**：单站 `postCatalogCountForSite(site) >= maxPostCatalog`（写死 **8**）直接将后续重扫标记为 `deferred`。只要 8 个 Y 站重扫画师卡在慢速串行封面阶段，新目录任务即被完全拦截，6 个端口长期空等。

3. **身份发现的逐像素比对全量拉 Y 原图，超时率 53% 且与封面共用 `'cover'` 通道**
   - **`src/server/identity/cross-source-evidence.js:44-58`**：`verifyYandeImage` 做逐像素严格相等比对（`a.data.equals(b.data)`），业务上**必须使用 `work.fileUrl` 原图，不能替换为 `sample_url`**。
   - **`src/server/wiring/startup-identity.js:214`**：`readYandeImage` 以 `timeoutMs: 15000` 走 `'cover'` 通道全量拉取 `fileUrl`，实测近 5 分钟 17 次请求中 **9 次撞 15 秒超时（53% 失败率）**，消耗 190 秒（占 Y 站全部 `cover` 耗时近 40%）。

## 4. 身份识别（`startup-discovery`）现状与 Y 站原图重试环路

### 4.1 `.data/r275.db` 实时进度

- **画师绑定覆盖**（全库 **929** 位画师）：已绑定任意账号 **920** 位（零绑定仅 **9** 位）；分站已绑 P **910**、D **917**、Y **761**，其中**有 P 无 Y 的画师 156 位**。
- **待人工审核候选（`binding_candidate` `status = 'pending'`）**：仅剩 **26 条**（`P: 15`、`Y: 5`、`D: 4`、`TUMBLR: 1`、`TWITTER: 1`）。
- **后台仍在运行**：`identity_event` 最近一次自动绑定记录在 `2026-12-25T03:52:46Z`（当地 12:52，连续自动绑定 `account:5783`–`5790` 共 8 个账号），说明启动身份发现尚未结束。

### 4.2 无限退避重试放大 Y 站负载（代码链）

- **`src/server/identity/startup-discovery.js:365-380`**：当 `visit()` 返回 `result.retry || linkRetry` 时，调用 `waitForRetry(attempt)` 后返回 `true`，外层 `for (let attempt = 0; await visit(artist, index, attempt); attempt++)` **无最大重试次数上限**。
- **`src/server/wiring/startup-identity.js:223-231`**：退避时间按 `min(30_000 * 4 ** attempt, 1_800_000)` 增长（30 秒 → 2 分钟 → 8 分钟 → 30 分钟封顶），到期后重新进入 `visit()`。
- **叠加效应**：156 位「有 P 无 Y」的画师走 `yandeBacklinks`（`cross-source-evidence.js:66-95`）时，凡搜图命中 Y 候选但无直连回链者，都会调 `readYandeImage(work.fileUrl)` 全量拉取 Y 无损原图；只要单张大图在 `15,000 ms` 内下不完，就触发 `retry: true` 并在退避到期后反复重拉，持续占用 Y 站 `'cover'` 通道并制造高超时率。

## 5. 后续优化方向（待确认后实施）

1. **封面流程优先信抓取接口元数据，禁止全量下载原图做动图检查**（`src/server/image/format.js` + `src/server/cover/fetcher.js`）：
   - **优先用接口字段直接判定**：各站抓取接口本身已直接给出原图类型与动图标记（P 站 `illustType` + `ugoira=False`；D/Y 站 `file_ext` / `file_url` 后缀与 `animated` / `animated_png` / `animated_gif` / `ugoira` 等 `tags`；G/R34 `file_url` 后缀与 `tags`；其余站点 `gallery-worker.py` 已设 `videos=False` / `livephoto=False`）。明显的 `gif` / `zip` / `mp4` / `webm` 或带动图标签的作品直接排除；普通 `.jpg` 本身不支持动画，无需再发额外原图请求验真身。
   - **同后缀多帧格式（如 PNG/APNG）仅做有限前缀检查**：如确需兜底防未打标的 APNG，仅通过 64 KiB `Range` 扫描 PNG 块顺序（首个 `IDAT` 前未出现 `acTL` 即确认静态）。
   - **硬约束**：在已有可用显示图（`sample_url` / `preview_url`）的前提下，**即使接口和前缀实在无法识别（例如 64 KiB 内未到达 `IDAT`、服务器不支持 `Range` 或非 JPEG/PNG 格式），也不要回退到全量下载原图**，杜绝为了封面动图门把几 MB 无损原图完整拉下来再丢弃。
2. **解耦 Y 站 `postCatalog` 阻塞**（`src/server/crawl/rescan-runner.js` / `record-pairs.js`）：评估提高或按端口数动态计算 `maxPostCatalog`，并优化单画师 `postCatalog` 阶段封面拉取并发，避免 8 个慢封面任务把 6 个端口的目录供给完全堵死。
3. **身份发现 Y 原图比对与重试治理**（`src/server/wiring/startup-identity.js` / `startup-discovery.js`）：为 `readYandeImage` 调整超时（15 s 对大 PNG 偏短）或设置独立分类/低优先级通道，并评估对单张持续超大超时原图的重试上限或尺寸预判，避免无限退避重拉拖累 Y 站常规抓取。
4. **慢节点与备用端口排查**：排查出口 IP `124.244.210.112`（跨 D/BILIBILI/Y 均延 2.3–2.5 s）及 Pixiv `7917`/`7918` 长期 `pending` 原因。
