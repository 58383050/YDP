# WEIBO / DEVIANTART 停摆与节点切换缺陷诊断（2026-12-25）

记录时间：2026-12-25 19:06（本地时间）  
范围：仅基于只读 SQLite（`.data/r275.db`）、`http://127.0.0.1:3001/api/dashboard/ports`、源码与无凭证 HTTP 探活取证；未修改生产库、未启停服务。

---

## 1. 现象与站点任务盘点

在实时看板快照（2026-12-25 18:54）中，`BILIBILI`（91.7%）、`D`（81.0%）、`R34`（86.0%）、`ARTSTATION`（90.5%）持续跑量，而多个站点接近或完全空闲。对照 `.data/r275.db` 中 `account` 与当前 `crawl_task`（`running` 116 条、`queued` 345 条，`account` 全为 `status = 'active'` 共 5775 条）结果如下：

### 1.1 正常空闲 / 基本抓完
| 站点 | 看板占比（18:54） | 账号总数 | 未完 `todo` | 已完 `done` | `run_todo` | `que_todo` | 结论 |
|---|---:|---:|---:|---:|---:|---:|---|
| SKEB | 0.2% | 185 | 0 | 185 | 0 | 0 | 全量已完成 |
| PAWOO | 0.5% | 94 | 0 | 94 | 0 | 0 | 全量已完成 |
| LOFTER | 1.0% | 29 | 0 | 29 | 0 | 0 | 全量已完成 |
| MISSKEY | 0.2% | 41 | 1 | 40 | 0 | 0 | 剩余 1 个不在当前 `running`/`queued` |
| TUMBLR | 0.0%（5 次 429） | 22 | 4 | 18 | 0 | 0 | 剩余 4 个不在当前 `running`/`queued`；窗口内有 429 |
| Y | 8.0% | 763 | 150 | 613 | 31 | 28 | 已完成 80%，尾量少 |
| ARTSTATION | 90.5% | 48 | 12 | 36 | 2 | 0 | 马上收尾 |
| NEWGROUNDS | 无窗口数据 | 0 | 0 | 0 | 0 | 0 | `account` 表无绑定账号 |

### 1.2 异常停摆（有大量未完账号但无任何真实请求）
| 站点 | 看板占比 | 账号总数 | 未完 `todo` | 已完 `done` | `run_todo` | `que_todo` | `crawl_task.progress_json` 报错 |
|---|---:|---:|---:|---:|---:|---:|---|
| WEIBO | 无窗口数据（`run.ok=0`、`run.network_error=0`） | 133 | 133 | 0 | 27 | 0 | `connection` × 12（0 次成功，最近 18:53） |
| DEVIANTART | 无窗口数据（`run.ok=0`、`run.network_error=0`） | 38 | 38 | 0 | 4 | 0 | `connection` × 3（0 次成功，最近 18:50） |

`account_fault` 表为空（0 行），`log_entry`（38 行）与 `artist_profile_error` 中也均无 `WEIBO`/`DEVIANTART` 记录。

---

## 2. 根因一：登录态探活卡死在 `unknown` → `connection`

### 2.1 数据库证据
两个站点各自仅绑定了 1 个 `platform_account`，且均长期停在 `unknown`：

- `WEIBO`：`platform_account.id = 15` → `gallery_account_health.login_state = "unknown"`（`checked_at = 1798192729`，即 2026-12-25 18:58:49）
- `DEVIANTART`：`platform_account.id = 17` → `gallery_account_health.login_state = "unknown"`（`checked_at = 1798192719`，即 2026-12-25 18:58:39）

### 2.2 代码链路
1. **`src/server/platform/accounts/gallery-accounts.js:141-144`**
   - 派发任务前发现 `current.loginState === 'unknown'` 时先执行 `verify(id, proxy)`。
   - 若探活结果仍为 `'unknown'`，直接设置 `outcome = 'connection'` 并 `continue`，**不会进入 `collect()` 发起真正的抓取请求**。
   - 因此 `/api/dashboard/ports` 上 `WEIBO`（端口 `0`、`8800`）和 `DEVIANTART`（端口 `7897`）均为 `status: "no-data"`、`run.ok = 0`、`run.network_error = 0`。
2. **`src/server/platform/gallery-worker.py:170-215`**
   - 仅 `TWITTER`、`BLUESKY`、`BILIBILI`、`TUMBLR`、`MISSKEY`、`PAWOO`、`SKEB` 与 `BOORU_TARGETS` 有专属探活分支。
   - `WEIBO`（`https://weibo.com/u/1`）和 `DEVIANTART`（`https://www.deviantart.com/artist/gallery/all`）未写专属探活，全部落入通用 `has_logout_control(engine)`（140–159 行）。
   - `has_logout_control(engine)` 使用 `allow_redirects=False` 请求 `engine.root + '/'`：
     - 只要 `response.status_code != 200` 就直接返回 `False` → `'unknown'`。
     - 即使返回 `200`，也要求静态 HTML 中存在匹配 `/(?:log[-_]?out|sign[-_]?out)/?$` 的 `<a href>` 或 `<form action>`。
   - `check_probe_response`（129–137 行）对 `401`/`403`/`429`/`>=500` 抛 `HttpError`；但 `verify()`（214–215 行）捕获 `(GalleryDLException, ValueError)` 后，非 `rejected_credential` 的错误一律静默返回 `'unknown'`，吞掉真实 HTTP 状态码与失败原因。

### 2.3 无凭证裸探活结果（2026-12-25 19:01–19:03）
- `WEIBO`（`https://weibo.com/`）
  - 直连：`HTTP 302`，跳转至 `passport.weibo.com/visitor/visitor?...`
  - 经 `7897`：`HTTP 302`，跳转至 `passport.weibo.com/visitor/visitor?...`
  - 经 `8800`：先报 `URLError: [Errno 2] No such file or directory`，复测报 `TimeoutError('_ssl.c:980: The handshake operation timed out')`
- `DEVIANTART`（`https://www.deviantart.com/`）
  - 经 `7897`：`HTTP 403`（风控拦截）

*(注：以上为不带 Cookie 的裸探活，用于验证链路可达性与拦截行为；并未解密打印用户凭证。)*

---

## 3. 根因二：`WEIBO` 端口 `8800` 后端节点故障，但自动切换不会触发

### 3.1 `8800` 实测状态（2026-12-25 19:02）
- `TCP 8800`：`LISTENING`（Clash 监听正常存在）
- 经 `8800` 访问 `http://ip-api.com/json`：**`HTTP 502`**
- 经 `8800` 访问 `https://weibo.com/`：**TLS 握手超时**
- 看板状态：`/api/dashboard/ports` 仍显示 `selection: "ready"`、`exit.ip: "203.10.98.186"`、`switch.stage: "none"`。

结论：**`8800` 监听端口活着，但背后选中的代理节点已故障（普通 HTTP 返 `502`、HTTPS 握手超时）。**

### 3.2 为什么自动选优 / 切节点没生效
在 `src/server/wiring/site-network.js:38,51-81` 中，`WEIBO` 不在 `PAUSE_ONLY_FAILOVER_SOURCES`（仅 `BILIBILI`），确实挂有 `createNodeFailover`；但当前触发面仅限：

1. **启动/重建端口时**：`createSiteLauncher` 选出当时可用的节点后即固定为 `selection: "ready"`。
2. **运行中收到 HTTP `429` 时**：仅 `onRateLimited`（75–81 行）调用 `getFailover(source)?.handleRateLimit(...)`。

以下两点导致故障节点长期不被切走：
- `network_error`（超时 / `502` / 断连）在 `site-ports.js` 中只调用 `recoverListener(port)` 检查监听端口是否仍在监听；因为 `TCP 8800` 仍在监听，不会触发节点切换。
- `WEIBO` 又卡在账号探活 `unknown` 阶段，无真实抓取请求打到 `8800`，既不会产生 `network_error` 也不会产生 `429`。

---

## 4. 后续修复方向（待确认后实施）

1. **补齐 `WEIBO` / `DEVIANTART` 专属探活**：在 `src/server/platform/gallery-worker.py` 为 `WEIBO`、`DEVIANTART` 添加真实的登录态校验接口（避免走 `has_logout_control` 的 `allow_redirects=False` 首页静态 HTML 检查），并保留探活失败时的实际原因/状态码便于排查（避免统一吞成 `'unknown'`）。
2. **故障节点自动切换**：在 `src/server/platform/site-ports.js` / `src/server/wiring/site-network.js` 中，将持续性节点传输故障（`502`/TLS 超时/连接失败）接入 `getFailover(source)` 切节点逻辑，而不仅限于 `429` 和 listener 缺失恢复。
3. **短期处置**：先更换或排查 `WEIBO` 的 `8800` 端口节点（或临时停用 `8800` 仅走直连/可用代理），再重验 `WEIBO`、`DEVIANTART` 登录态。


---

## 5. 晚间复查与新证据（2026-12-25 22:15–22:28 本机时钟 / 23:15–23:28 JST）

### 5.1 凭证更新后仍停在 `unknown`（数据库实查）
| 站点（账号） | `platform_credential.updated_at`（本机） | `gallery_account_health.checked_at`（本机） | `login_state` | `site_port` 绑定 |
|---|---:|---:|---|---|
| `WEIBO`（40） | 2026-12-25 19:34:15 | 2026-12-25 22:05:12 | `unknown` | `0`（已绑 40）/ `8800`（未绑） |
| `DEVIANTART`（17） | 2026-12-25 19:42:27 | 2026-12-25 21:31:43 | `unknown` | `7897`（已绑 17） |
| `TUMBLR`（42） | 2026-12-25 20:01:03 | 2026-12-25 21:56:32 | `unknown` | `7897`（已绑 42）/ `8700`（未绑） |
| `BLUESKY`（13） | 2026-12-15 14:31:04 | 2026-12-23 17:53:09 | `lapsed` | 历史失效账号（`12` 号为 `valid`） |

### 5.2 `crawl_task`（20,943 个 `failed_retryable`）主要卡点分布
因 `crawl_task` 按画师（`artist_id`）建任务，任一平台异常即拖累整条任务进入 `failed_retryable`。解析 `progress_json.facts` 中异常 `outcome` 命中次数 Top 项：
- `WEIBO`：`connection` × **5,134**（`0/139` 完成）
- `TWITTER`：`connection` × **3,788** / `read_failed` × 784 / `timeout` × 65
- `BLUESKY`：`auth_invalid` × **2,351**（受 `13` 号 `lapsed` 账号影响）
- `Y`：`connection` × **1,881** / `read_failed` × 281 / `timeout` × 92
- `DEVIANTART`：`connection` × **1,507**（`0/39` 完成）
- `BILIBILI`：`connection` × **990** / `http_429` × **833**
- `SKEB`：`connection` × **945** / `read_failed` × 91
- `R34`：`connection` × **834** / `timeout` × 164
- `TUMBLR`：`http_429` × **660**（`18/24` 完成）
- `G`：`connection` × 429 / `timeout` × 394 / `http_429` × 323
- `D`：`connection` × 468 / `timeout` × 263
- `P`：`timeout` × 265 / `no_eligible_port` × 66

另有大量未标异常 `outcome` 但 `exhausted=false` 的伴生账号记录（`Y` 2,390、`D` 1,915、`P` 1,464、`TWITTER` 1,133）。

### 5.3 只读连通性实测与证书检查
1. **`TUMBLR`（本机 Python SSL 证书链校验失败，非站点证书过期）**
   - `7897` 与 `8700` 访问 `https://api.tumblr.com/v2/blog/staff.tumblr.com/info` 均报：`[SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: certificate has expired (_ssl.c:997)`。
   - 提取叶子证书：`CN=tumblr.com`，签发者 `Let's Encrypt YE2`，有效期 **`Dec 10 17:18:44 2026 GMT -> Mar 10 17:18:43 2027 GMT`**（未过期）。
   - 跳过证书校验后经 `7897` 立即返回 `HTTP 401 Unauthorized`（无 OAuth 时预期响应），说明代理与网络均正常。
2. **`DEVIANTART`（12 个启用端口全部 `HTTP 202`，非单端口问题）**
   - 无凭证请求 `https://www.deviantart.com/settings`：端口 `7897`、`7900`、`8000`、`8100`、`8200`、`8300`、`8400`、`8500`、`8600`、`8900`、`9000`、`9100` **全部返回 `HTTP 202`**（WAF / 质询拦截，仅换 Clash 端口无效）。
3. **`WEIBO`（代理端口不通，直连可通）**
   - `8800`、`8200`、`8500` 访问 `https://weibo.com/ajax/config/get_config` 均 ~4s `URLError`（`8800` 实测 SSL `EOF occurred in violation of protocol`）。
   - 直连 `0` 可达（237–400ms）：不带 Cookie 时返 `HTTP 403` 或 `Sina Visitor System` HTML 访客页。

### 5.4 `启动瀑布流` 控制台截图实证（2026-12-25 23:27 JST）
- **`WEIBO`（`id=40`）实际为探活误判**：连续打印 `gallery account verify unknown platform=WEIBO id=40 reason=weibo_ok_1 status=200`。
  - 原因在 `src/server/platform/gallery-verify.py:69-76`：`verify_weibo` 要求同时满足 `ok == 1` 且 `data.login is True` 或 `data.uid` 非空才返回 `valid`；当接口已返回 `HTTP 200` + `ok: 1` 但 `data` 不含这两个字段时，落入兜底返回 `unknown`（`weibo_ok_1`）。
- **`DEVIANTART`（`id=17`）在服务进程内连接超时**：连续打印 `gallery account verify unknown platform=DEVIANTART id=17 reason=ConnectTimeout`。
- **Clash 热重载 / 节点读取异常连带影响 Pixiv**：
  - `Clash listener hot-reload failed: ABORT_ERR`
  - `Clash node read failed 7911~7917 ABORT_ERR`
  - `Pixiv 独立出口分配不足，已分配口数 0` → `startup identity request failed source=P outcome=no_eligible_port`

### 5.5 补充复查与纠偏（2026-12-25 23:31 JST）
1. **纠偏：`TUMBLR` 并非 `certifi` 证书问题**
   - 本机 `Python 3.10.3` 装有 `certifi 2026.11.20` 与 `requests 2.32.3`。
   - 用 `requests.get('https://api.tumblr.com/v2/blog/staff.tumblr.com/info', proxies={'https':'http://127.0.0.1:7897'})` 实测**直接返回 `HTTP 401`，无 SSL 错误**（此前 `certificate has expired` 仅发生在裸 `urllib` 走 Windows 系统证书库时）。
   - `gallery-dl` / `gallery-verify.py` 使用 `requests` + `certifi`，因此 `TUMBLR`（`42`）在服务里返回 `unknown` 的实际原因仍待从控制台日志确认（常见为 `429` 或 `anonymous_tumblr_response`；近 1 小时 `TUMBLR` 累计记有 `http_429` × 39、`connection` × 2）。
2. **`BLUESKY` `13` 号（`lapsed`）仍在启用中被派任务**
   - `site_port` 中 `('BLUESKY', 8100, 1, 13, '')` 仍为 `enabled = 1`（`7897` 绑 `12` 号 `valid`）。
   - `failed_retryable` 中 `BLUESKY` 的 `auth_invalid` 共 **2,351** 条，时间跨度 `2026-12-17 22:07:55` 至 `2026-12-25 21:32:42`（本机时钟）；最近 1 小时内仍新增 **24** 条。
3. **Clash `ABORT_ERR` 与 Pixiv 出口不足对应源码位置**
   - `src/server/platform/clash-listener-sync.js:91`：`Clash listener hot-reload failed:`
   - `src/server/platform/clash-node.js:180`：`Clash node read failed`
   - `src/server/platform/pixiv-node-probe.js:111`：`Pixiv 独立出口分配不足，已分配口数`
4. **各站 `failed_retryable` 最近 1 小时异常分布（本机时钟）**
   - `WEIBO`：总 5,170（最新 `22:05:12`，近 1h `connection` × 1）
   - `DEVIANTART`：总 1,507（最新 `19:40:46`，近 1h `connection` × 63）
   - `TUMBLR`：总 707（最新 `20:09:18`，近 1h `http_429` × 39、`connection` × 2）
   - `TWITTER`：总 4,637（最新 `20:13:54`，近 1h `connection` × 20、`read_failed` × 34）


---

## 6. 凌晨复查与调度架构问题清单（2026-12-26 00:23–03:41 JST）

### 6.1 进度与队列快照（2026-12-26 03:38 JST / 02:38 本机时钟）
- `crawl_task` 状态：`failed_retryable` **21,009**、`done` **602**、`queued` **508**（全部为 `tier=3, full_history`，ID 范围 `16536`–`22130`）、`running` **11**（`tier=1` × 1、`tier=3` × 10，均在近 2 分钟内活跃更新）、`failed_terminal` **1**。
- 当前活跃出数据端口：**22 个**（`P:7911` `166`、`R34:7897` `167`、`D` 6 口共 `68`、`TWITTER` 5 口共 `34`、`G` 2 口共 `28`、`Y` 6 口共 `14`）。
- 账号完成增量（23:08 → 00:23 JST）：共完成 **+22**（`Y` +6、`D` +5、`BILIBILI` +4、`G` +4、`BLUESKY` +1、`TWITTER` +1、`P` +1）。

### 6.2 `SKEB` 看似“停摆”的真实原因（队列饥饿，非站点故障）
- `SKEB` 两个端口（`7897`、`8600`）最后一次活跃在 `2026-12-25 21:56–21:57`（本机时钟），此后均为 `idle`（`0/200`）；原有 **185 个** `SKEB` 账号已全部完成。
- 剩余 **7 个**未完成 `SKEB` 账号全部属于新导入画师：
  - `artist=933`（`oshino_ye`）→ `task=22039`
  - `artist=938`（`mikkan0727`）→ `task=22062`
  - `artist=941`（`mhbokujou_tym`、`toyomanr181`）→ `task=22067`
  - `artist=953`（`manic_shd`）→ `task=22081`
  - `artist=954`（`fuwa2_om`、`omelet_tomato`）→ `task=22083`
- 这 5 条任务全部为 `tier=3`、`queued`、`fail_count=0`、`facts` 中无 `SKEB` 记录。
- 原因在 `src/server/crawl/repository.js:185-190`（`claimPage`）：调度器严格按 `tier` + `ORDER BY id` 从小到大拉任务。上述 5 条排在 508 条队列最末端，未轮到执行前 `SKEB` 空闲端口分不到任何请求。

### 6.3 架构问题：单条画师级队列而非按站点独立队列
当前 `crawl_task` 以 `artist_id` 为粒度，把一个画师名下所有站点打包成同一条任务，带来三个明确副作用：
1. **连坐拖累**：任一站点异常（如 `WEIBO` / `DEVIANTART` / `BLUESKY` `13` 号）都会让整条画师任务落入 `failed_retryable`，导致 `failed_retryable` 堆积至 21,009、`done` 长期停在 602。
2. **空闲站点饥饿**：快站/空闲站（如 `SKEB`）无法跳过队头阻塞去拉取队尾新画师名下属于自己的账号。
3. **吞吐浪费**：所有站点共用同一个 `running` 槽位池，慢站/超时任务占槽位时，其他快站无法插空清尾。

**改进方向**：后续可评估将抓取执行粒度拆为 **按 `(artist_id, platform)` 的分站队列**（各站端口空闲即拉活，互不连坐）；属核心表与完成度聚合逻辑改造，需单独排期。

### 6.4 当前汇总问题清单（按优先级）
1. **`WEIBO`（`id=40`，`0/139`）**：`verify_weibo`（`src/server/platform/gallery-verify.py:69-76`）对 `HTTP 200` + `ok: 1` 误判为 `weibo_ok_1` → `unknown`；且代理端口 `8800` 不通，仅直连 `0` 可达。
2. **`BLUESKY`（`id=13`，`lapsed`）**：`site_port` 中 `('BLUESKY', 8100, 1, 13, '')` 仍为启用状态，持续打出 `auth_invalid`（累计 2,351 条，近 1h 新增 24 条）。
3. **`TUMBLR`（`id=42`，`18/24`）**：`requests` + `certifi 2026.11.20` 证书链正常（非 SSL 问题），需从控制台日志确认 `unknown` 实际原因（`429` 或 `anonymous_tumblr_response`）。
4. **`DEVIANTART`（`id=17`，`0/39`）**：12 个启用端口裸请求全部返回 `HTTP 202`（WAF 质询），服务进程内报 `ConnectTimeout`，单纯换代理端口无效。
5. **Clash 热重载 / 节点读取异常导致 `Pixiv` 出口不足**：`src/server/platform/clash-listener-sync.js:91`、`clash-node.js:180` 出现 `ABORT_ERR`，触发 `pixiv-node-probe.js:111` 分配到 0 个独立出口（`P` 出现 `no_eligible_port`）。
6. **主力站网络错误与限流**：`TWITTER`（`connection` 3,788 / `read_failed` 784）、`BILIBILI`（`connection` 990 / `http_429` 833）、`Y`（`connection` 1,881）、`R34`（`connection` 834）。
7. **调度粒度重构（中长期）**：评估按 `(artist_id, platform)` 拆分分站队列，消除连坐重试与空闲站点饥饿（如 `SKEB` 队尾 5 条任务）。
8. **待确认项**：`K` 站 13 个账号（`0/13`）未出现在端口监控中。

### 6.5 补充纠偏：增量（`incremental`）与全量（`full-rescan`）两套流水线实证（2026-12-26 03:43 JST）
*(纠偏第 6.2 节表述：5 条 `SKEB` 新画师任务并不在 508 条队尾，而是躺在 `round_id = 1` 的 `incremental` 轮中，该轮仅 25 条 `queued` 且 `running = 0`。)*

1. **两层区分（代码依据）**
   - `crawl_round.kind`：`incremental`（库里仅 `round_id = 1`，由 `src/server/crawl/task-drain.js` 调度）vs. `full-rescan`（库里已累计建出 **24,004** 轮，由 `src/server/crawl/rescan-runner.js` 调度；其中设计有 `incrementalActiveForSite` / `hasIncrementalBacklog` 让路检查）。
   - `crawl_task.scope`（`src/server/crawl/scope.js:8`）：`return account?.firstFullDone ? 'incremental' : 'full_history';`。只要画师名下有任一账号未完成首次全量，即使在 `incremental` 轮里也会标为 `full_history`。

2. **按 `(round.kind, scope, status)` 拆分的真实分布**
   - `('full-rescan', 'full_history', 'failed_retryable')`：**19,192**
   - `('incremental', 'full_history', 'failed_retryable')`：**1,815**
   - `('incremental', 'full_history', 'done')`：**506**
   - `('full-rescan', 'full_history', 'queued')`：**483**
   - `('full-rescan', 'full_history', 'done')`：**88**
   - `('incremental', 'full_history', 'queued')`：**25**（`running = 0`）
   - `('full-rescan', 'full_history', 'running')`：**11**
   - `('incremental', 'incremental', 'done')`：**8**
   - `('incremental', 'incremental', 'failed_retryable')`：**2**
   - `('incremental', 'full_history', 'failed_terminal')`：**1**

3. **`round_id = 1`（`incremental` 轮）25 条 `queued` 全部未开工的实证**
   - 时间范围：全部创建于 `2026-12-25 20:47:01` 至 `22:03:15`（本机时钟），均为新导入画师（`artist=933..956`、`925`，含 5 条 `SKEB` 任务 `22039`、`22062`、`22067`、`22081`、`22083`）。
   - `progress_json` 长度均为 **18 字节**（空进度），`fail_count = 0`，从未真正开始执行。
   - **原因**：`task-drain.js:281-284` 在 `!active.size` 时直接 `return` 退出 `drain` 循环；若新画师导入后未重新唤醒/启动 `runTasks()`，这 25 条会一直停在 `queued`。而正在跑 11 条任务的 `rescan-runner.js` 只处理 `full-rescan` 轮，不会拉取 `round_id = 1` 的任务。
   - **附带发现（幽灵任务）**：`t=22060`（`artist=937`，已删空账号的 `Jeck`，`todo=[]`, `all=0`）仍残留在 `round_id = 1` 的 `queued` 中。

4. **`failed_retryable` 滚到 21,009 的放大机制**
   - `full-rescan` 每次补扫都会新建 `crawl_round(kind='full-rescan')`；受 `WEIBO`、`DEVIANTART`、`BLUESKY` `13` 号、`TWITTER`、`BILIBILI` 等失败影响，单画师反复重试后累计产生了 **24,004** 个 `full-rescan` 轮与 **19,192** 条 `failed_retryable`。
