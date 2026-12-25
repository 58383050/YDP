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
