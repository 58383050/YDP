# Group 只读核查报告：网络与站点代理端口

## 任务目标

核查项目端口配置、本机 TCP 监听与 `/api/dashboard/ports` 的对应关系，解释 `7908`、`7915–7918`、`8388–8390` 等端口显示 `pending` 的原因。

## 本轮边界

- 角色：Group `group/group`，只读事实核查。
- 批次/seq：用户本轮直接派单，未提供 seq。
- 允许写入：仅本报告 `artifacts/B03/circle-y123-20261218/report-group-network-ports-check.md`。
- 禁止修改：`src/`、`tests/`、`.data/r275.db`；未修改。
- 生产服务：核查时 `127.0.0.1:3001` 已有 Node 服务监听（PID 109248）；未启动、停止或重启服务。
- 数据隔离：未创建或切换数据目录；数据库仅以 `readOnly: true` 查询。

## 实际命令和退出码

以下命令均只读；PowerShell/Node 退出码均为 `0`，未运行测试或构建。

1. `git status --short --branch`、`git log -5 --oneline`、目标路径 `git diff`/`git diff --cached`：确认工作树已有并行改动，本轮未触碰。
2. `Get-NetTCPConnection -State Listen`：采集本机监听端口及 OwningProcess。
3. `Invoke-RestMethod http://127.0.0.1:3001/api/dashboard/ports`：HTTP 200，采集只读端口观测视图。
4. `Invoke-RestMethod http://127.0.0.1:3001/api/platform/ports`：HTTP 200，采集当前站点端口路由列表。
5. `node --input-type=module -e` + `DatabaseSync('.data/r275.db', { readOnly: true })`：只读查询 `site_port`、`port_account`、`port_observation` 的表结构与相关行。
6. `Select-String` 读取当前 Clash Verge 运行时配置中的 `mixed-port`/`listeners` 端口字段：仅提取端口配置，不输出凭据。

## 事实结果

### 1. 项目配置来源

根目录 `config.json` 当前不存在；`src/server/config.js:30` 默认应用端口为 `3001`，不定义站点代理端口。

站点代理端口的静态默认值来自：

- `src/server/platform/limits.js:3`：Pixiv 候选口固定为 `7911–7918`。
- `src/server/platform/egress-ports.js:3`：D 辅助口为 `7907`，Y 辅助口为 `8377`。
- `src/server/platform/site-ports.js:13-15`：P 使用候选口；D/Y 使用辅助口；其他站点默认 `7897`；`BILIBILI/WEIBO/LOFTER` 默认直连 `0`。
- `src/server/platform/site-ports.js:19,38-44`：运行时还会读取数据库 `site_port` 表，把 `enabled=1` 的端口加入该站点的逻辑路由。

当前数据库 `site_port` 中与本次核查直接相关的启用行：

- `D:7908`，`enabled=1`。
- `Y:8388`、`Y:8389`、`Y:8390`，均 `enabled=1`。
- `P` 没有额外的 `site_port` 覆盖行，P 仍由固定候选 `7911–7918` 构成。

当前 Clash Verge 运行时配置（`%APPDATA%\io.github.clash-verge-rev.clash-verge-rev\clash-verge.yaml`）中：

- `7897` 以 `mixed-port` 定义。
- `listeners` 定义了 `7907`、`7911–7918`、`8377` 等端口。
- 未定义 `7908`、`8388`、`8389`、`8390`。

`GET /api/platform/ports` 同时返回了上述数据库路由，包括 `7908`、`8388–8390`，因此这些端口会进入 `/api/dashboard/ports` 的逻辑视图，但不代表本机一定存在 TCP 监听。

### 2. 本机实际监听对照

采集时间：`2026-12-22 18:49:30 +08:00`。

| 端口 | 本机 TCP 监听 | 监听地址/进程 | 对照结论 |
| --- | --- | --- | --- |
| `7897` | 有 | `127.0.0.1`，`verge-mihomo`（PID 106472） | Clash 混合代理主口，存在监听 |
| `7907` | 有 | `127.0.0.1`，`verge-mihomo`（PID 106472） | D 辅助口，存在监听 |
| `7908` | 无 | — | 项目数据库仍启用，但本机无监听 |
| `7911` | 有 | `127.0.0.1`，`verge-mihomo`（PID 106472） | P 候选口，存在监听 |
| `7912` | 有 | `127.0.0.1`，`verge-mihomo`（PID 106472） | P 候选口，存在监听 |
| `7913` | 有 | `127.0.0.1`，`verge-mihomo`（PID 106472） | P 候选口，存在监听 |
| `7914` | 有 | `127.0.0.1`，`verge-mihomo`（PID 106472） | P 候选口，存在监听 |
| `7915` | 有 | `127.0.0.1`，`verge-mihomo`（PID 106472） | P 候选口，存在监听 |
| `7916` | 有 | `127.0.0.1`，`verge-mihomo`（PID 106472） | P 候选口，存在监听 |
| `7917` | 有 | `127.0.0.1`，`verge-mihomo`（PID 106472） | P 候选口，存在监听 |
| `7918` | 有 | `127.0.0.1`，`verge-mihomo`（PID 106472） | P 候选口，存在监听 |
| `8377` | 有 | `127.0.0.1`，`verge-mihomo`（PID 106472） | Y 辅助口，存在监听 |
| `8388` | 无 | — | 项目数据库仍启用，但本机无监听 |
| `8389` | 无 | — | 项目数据库仍启用，但本机无监听 |
| `8390` | 无 | — | 项目数据库仍启用，但本机无监听 |

同次扫描还看到 `verge-mihomo` 在 `7898`、`7899`、`7902–7906`、`8381`、`8382` 监听；这些不是本次重点端口，仅作为本机代理客户端仍在运行的事实记录。应用服务 `3001` 由 Node 监听，不是代理端口。

### 3. `/api/dashboard/ports` 采样

API `asOf`：`2026-12-22 18:49:33 +08:00`。

| 端口/来源 | API 状态 | 关键字段 |
| --- | --- | --- |
| `7897`（G、TWITTER、R34、ARTSTATION 等） | `running`/`idle`/`pending` 按来源不同 | 端口本身有监听；各站点来源的观测覆盖不同 |
| `7907`（D） | `running` | 有监听且有当前请求观测 |
| `7908`（D） | `pending` | `stale=true`，`selection=failed`，`window.covered=false`，无本次运行观测 |
| `7911–7914`（P） | `running`（采样时） | 有监听、有出口登记和当前请求观测 |
| `7915`（P） | `pending` | 有监听；`exit=null`，`exitConflict` 指向 `7914`，`window.covered=true` |
| `7916`（P） | `pending` | 有监听；`exit=null`，`exitConflict` 指向 `7912`，`window.covered=true` |
| `7917`（P） | `pending` | 有监听；`exit=null`，`exitConflict` 指向 `7913`，`window.covered=true` |
| `7918`（P） | `pending` | 有监听；`exit=null`，`exitConflict` 指向 `7912`，`window.covered=true` |
| `8377`（Y） | `running` | 有监听且有当前请求观测 |
| `8388–8390`（Y） | `pending` | 均 `stale=true`，`selection=failed`，`window.covered=false`，无本次运行观测 |

### 4. `pending` 的解释

`/api/dashboard/ports` 不是 `Get-NetTCPConnection` 的镜像。它由 `sitePorts.list()` 的逻辑路由、历史观测和本次运行观测聚合而成，见 `src/server/crawl/port-observer.js:305-363`；端口状态由 `src/server/crawl/port-observer-query.js:193-209` 推导：

- `routingConfirmed === false` 时直接返回 `pending`。
- 没有登记出口 `exitRegistered=false` 时返回 `pending`。
- `window.covered=false` 表示本运行尚无可证明覆盖该端口的观测窗口，不等同于“端口已关闭”。
- `selection` 是动态站点端口启动器状态；`site-ports.js:122-142` 在启动失败时把状态置为 `failed`，动态端口需要成功取得唯一出口后才能进入可用状态。

因此，两组端口虽然都显示 `pending`，原因不同：

1. **`7915–7918`：有真实监听，但出口不唯一。**
   - 本机监听和 Clash 配置都存在。
   - 端口出口检查发现它们与其他 P 口使用同一出口 IP，无法登记为唯一出口：`7915` 与 `7914` 冲突，`7916`/`7918` 与 `7912` 冲突，`7917` 与 `7913` 冲突。
   - 结果 `exit=null`、`exitConflict` 有值，`routingConfirmed=false`，按状态推导规则显示 `pending`。这不是端口未监听，而是唯一出口登记未通过。

2. **`7908`、`8388–8390`：数据库有启用路由，但当前没有监听和对应 Clash 配置。**
   - `site_port` 表仍保存这些 `enabled=1` 行，所以 API 会把它们列出。
   - 当前 Clash 运行时配置没有这些监听定义，本机也没有 TCP 监听；动态启动器的 `selection` 为 `failed`。
   - 它们只有上一次运行留下的历史观测，`stale=true`、`window.covered=false`、无本次运行观测，且没有登记出口，因此状态保持 `pending`。

结论：`pending` 是“项目端口视图尚不能确认该路由可用”的事实状态，不是单纯的 TCP 监听检测结果。`7915–7918` 的问题是出口冲突；`7908` 和 `8388–8390` 的问题是数据库路由与当前 Clash/本机监听配置不一致。

## 变更文件

- 新增：`artifacts/B03/circle-y123-20261218/report-group-network-ports-check.md`。
- 未修改：`src/`、`tests/`、`.data/r275.db`、生产服务。

## 测试和负例

- 未运行测试、构建或产品代码变更；本任务是只读事实核查。
- 已遵守负例边界：未写数据库、未启停生产服务、未修改源码或测试、未把数据库账号/凭据内容写入报告。

## 未解决、缺测和 WARNING

- `7908`、`8388–8390` 的 `site_port` 启用行与当前 Clash 配置不一致；Group 只记录事实，不判断应删除历史路由还是恢复监听。
- `7915–7918` 虽有监听，但出口 IP 冲突；需要主控/产品侧决定是否调整上游节点映射或接受这些候选口暂不可用。
- 根目录 `config.json` 不存在；若后续需要统一网络配置，应以当前代码默认值、数据库路由和 Clash 运行时配置三者为核对对象。
- 本次 API 状态是采样时刻的只读快照；`running/idle/pending` 会随请求和观测变化。

## 下一步

1. 主控核对是否保留数据库中的 `7908`、`8388–8390` 路由。
2. 主控决定是否处理 `7915–7918` 的出口 IP 冲突。
3. 在获得明确授权前，Group 不修改配置、不启停服务、不写数据库。
