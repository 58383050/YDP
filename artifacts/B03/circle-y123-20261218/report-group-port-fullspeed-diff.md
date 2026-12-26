# Group 只读历史核查：端口“满速时期”与当前版本差异

- 角色：Group（`group/group`）
- 日期：2026-12-22（Asia/Shanghai）
- 任务：定位“各个端口都跑满、全端口满速”时期对应的提交与实测报告，对比该版本与当前版本的端口配置、站点路由、出口冲突检测和端口调度。
- 当前基线：`main` / `024630974c80cc0b3e12dec454b5982b534c6cb0`（2026-12-22 17:50:17 +0800）
- 历史实机基线：`7562eb7ad8bd2603e9f48775c1e3053e56bb06ea`（2026-12-17 23:34:15 +0800）
- 写入范围：仅本报告 `artifacts/B03/circle-y123-20261218/report-group-port-fullspeed-diff.md`。
- 禁止边界：未修改 `src/`、`tests/`、`.data/r275.db`；未启动、停止或重启生产服务；未运行构建或测试；未访问外站；未写数据库。
- 数据隔离：本轮没有新增隔离数据目录。本轮只读取 Git 对象、现有源码和既有报告/JSON，不重新采集生产服务。

## 1. 结论摘要

1. **没有找到“所有站点、所有候选端口同时跑满”的字面实测证据。** 最接近该描述的是 `7562eb7` 的 T10 采样：P 的五个活跃 Ajax 口达到理论间隔的 `95.5%–98.1%`，D 两个口达到 `96.3%`，ARTSTATION、R34、SKEB、Twitter 等也接近各自限流上限；但 P 的 `7912` 为 idle、`7917/7918` 为 pending，Y 四口只有 `4.3%–55.2%`，BILIBILI、TUMBLR 等也明显未满。因此，准确口径应是“**多数可派、高活跃站点接近各自限流上限**”，不是“全站全端口满速”。
2. **与该实机采样直接对应的是 `7562eb7`。** 历史报告目录为 `artifacts/B05/live-7562eb7-20261217-234019/`，核心报告是 `report-delta.md` 与 `report-review.md`。
3. **满速行为的主要机制来自 `29b9c4f`。** 该提交把站点调度从“按通用槽数阻塞”改为按每口最短起始间隔持续派发，并新增 `docs/site-rate-limits.md`；后续 `8bcd870`、`d595691` 再补目录窗口和按站点独立队列，最终由 `7562eb7` 被 T0/T5/T10/T15 实机采样。
4. **`7562eb7..HEAD` 没有降低端口候选数、请求间隔或出口唯一性约束。** `limits.js`、`egress-ports.js`、`port-arbitration.js`、`site-node.js`、`pixiv-node-probe.js`、`pixiv-node-ranking.js`、`request-interval.js`、`request-lanes.js`、`request-clock.js`、`pixiv-ajax.js`、`docs/site-rate-limits.md` 均无 diff。
5. **当前可用端口减少的直接事实是运行时路由/监听输入变化。** 当前 P 仅 `7911–7914` 可派，`7915–7918` 虽监听但真实出口 IP 与其他 P 口冲突；D 仅 `7907` 监听并运行，数据库仍启用的 `7908` 无监听；Y 仅 `8377` 监听并运行，数据库仍启用的 `8388–8390` 无监听。当前活跃口自身仍接近限流上限，因此现有证据不支持“端口调度时钟退化”这一归因。

## 2. 执行与只读边界

本轮执行的是只读 Git/文件核查，正式读取入口包括：

```powershell
git status --short --branch
git log -5 --oneline
git diff -- src/server/platform/site-ports.js src/server/wiring/site-network.js src/server/platform/port-pool.js src/server/crawl/engine.js
git diff --cached -- src/server/platform/site-ports.js src/server/wiring/site-network.js src/server/platform/port-pool.js src/server/crawl/engine.js
git show -s --format='%H%n%ci%n%s' 7562eb7 ad13095 29b9c4f d595691 8bcd870 38a2644
git diff --quiet 7562eb7..HEAD -- <端口配置、限流和出口冲突文件>
git diff --stat 7562eb7..HEAD -- <关键调度文件>
```

另读取了 Grill 有效规则 JSON、当前维护台账、历史 B05 报告/JSON、当前 B03 采样报告/原始 JSON 和网络端口核查报告。目标源码的 `git diff` 与 `git diff --cached` 均为空。正式 Git 读取命令退出码为 `0`；未运行测试或构建，不存在测试退出码。

## 3. 提交时间线

| 提交 | 时间 | 作用 | 与“满速”证据的关系 |
|---|---|---|---|
| `ad13095` | 2026-12-14 21:37 | `perf(crawl,platform,download,cover): saturate all qualified ports and eliminate cross-artist serial queues` | 以“saturate all qualified ports”命名的提交；附 `artifacts/closing-final/astra-saturate-ports.md`。报告主要是受控调度测试和真实生产诊断，当时 P 八口仍多为 pending，不能当作“全端口实机满速”证据 |
| `38a2644` | 2026-12-16 05:15 | 动态站点端口、默认 `7897`、站点速度排序、并行抓取基础 | 端口配置基础设施 |
| `29b9c4f` | 2026-12-17 12:29 | 新增 `docs/site-rate-limits.md`；用起始间隔时钟替换通用槽数阻塞 | 满速行为的核心机制提交 |
| `8bcd870` | 2026-12-17 13:12 | 调整目录并发窗口、BILIBILI 上限和一手站绑定 | 对目录积压/吞吐的补充 |
| `d595691` | 2026-12-17 14:27 | `site-ports.js` 从共享 pending 改为按站点独立队列 | 避免不同站点互相占住同一队列 |
| `7562eb7` | 2026-12-17 23:34 | 合入上述能力并作为 B05 生产采样版本 | T0/T5/T10/T15 实机报告对应版本 |
| `0246309` | 2026-12-22 17:50 | 当前 HEAD，新增 watchdog/队列诊断等 | 本轮对比的当前版本 |

因此，回答“当初满速时期的 commit”时应区分两层：

- **实机采样版本**：`7562eb7`。
- **调度机制核心提交**：`29b9c4f`；`ad13095` 是更早的“合格端口饱和”命名提交，但不是本轮所称 T10 实机证据版本。

## 4. Grill 规则与维护台账依据

### 4.1 规则原件

- `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:597-606`
  - `G-CAND-98` / `R09-PORT-01`：Pixiv 最多 8 个候选口，实际可用数可少于 8；失败最多尝试 4 个其他合格口；“允许 8 口参与调度不等于承诺同时 8 口活跃或每口 8 并发”。
  - `G-CAND-99`：Pixiv 封面、高清预览、正式原图及其他共用图片任务，每合格口合计最多 3 个正在传输；八口理论最多 24 路，但不承诺同时活动。
- `G_CURRENT_EFFECTIVE_CLEAN.json:1529-1532`
  - `G-CAND-251`：Pixiv 所有同时启用端口不得共享上游节点或真实出口 IP；IP 不足时端口必须不可用或待确认，不能伪装满足 8 口。
- `_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F14.json`
  - `GM-188`：前台高清预览/正式下载优先。
  - `GM-189`：沿用旧并发策略，后发例外为 G-CAND-98/99。
  - `GM-196`：沿用原限速/节流机制。

这些规则已经明确否定“8 个端口必须同时活跃”的解释；当前 `7915–7918` 因出口冲突进入 pending 与 `G-CAND-251` 的方向一致，而是否全部 8 口可恢复属于上游节点/出口配置问题。

### 4.2 维护台账

- `artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md:207`
  - 要求 G/R34 共口独立调度；同口不同站点各自限流且不互阻；结合端口固定材料核对 Y/P/B/Tumblr 历史积压、429 及低利用率。
- 同台账历史性能项记录了“端口/缓存/勾选竞态”和真实生产低利用仍待核验；本轮报告只给出历史对照事实，不把历史 PASS 当作当前验收。

### 4.3 WARNING：规则文本与当前限流文档存在字面差异

- `docs/site-rate-limits.md:3-26` 标注为 2026-12-17 后发裁决，采用“相邻请求开始时间”时钟，并写明取消原每口三槽、慢批 Ajax 两路重叠和全局 24 路传输上限。
- `G-CURRENT_EFFECTIVE_CLEAN.json` 中的 `G-CAND-98/99` 仍保留普通 Ajax 每口 3 在途、慢批 2 并发及图片每口 3 槽的文字。
- 当前 `port-pool.js:158-160` 的 `eligible()` 确实只检查资格、冷却与起始时间，不按 `imageSlots < 3` 或 `ajaxInFlight < 3` 阻塞。
- 同一文档 `docs/site-rate-limits.md:21` 仍写“空闲 Python 进程最多保留 24 个”，而当前 `gallery-process.js:13` 已是 `idleCapacity = 4`；这是文档与实现的另一处字面不同步，但不改变端口限流或出口冲突判定。

本轮不替产品作裁决；这里只登记“有效 Grill 文本、后发文档与当前代码的字面不一致”，供主控/Astra 后续判定哪份后发裁决正式覆盖旧参数。

## 5. 历史 `7562eb7` 实测证据

### 5.1 报告与原始文件

- 主报告：`artifacts/B05/live-7562eb7-20261217-234019/report-delta.md`
- 复核报告：`artifacts/B05/live-7562eb7-20261217-234019/report-review.md`
- 原始快照：
  - `T0.json`
  - `T5.json`、`T5-summary.json`
  - `T10.json`、`T10-summary.json`
  - `T15.json`、`T15-summary.json`

### 5.2 T5/T10/T15 端口利用率对照

利用率为报告按“窗口启动数 × 最短间隔 ÷ 300000ms”计算的观测值；P Ajax 理论值为 187.5 次/5 分钟，D/Y 理论值为 375 次/5 分钟。

| 采样 | P Ajax 活跃口利用率 | D `7907/7908` | Y `8377/8388/8389/8390` | 说明 |
|---|---|---:|---|---|
| T5 | `7911/7913/7914/7915/7916`：`33.1%–34.1%` | `65.9% / 37.1%` | `63.5% / 22.7% / 32.0% / 34.9%` | T5 全部 `covered=false`，只能作启动阶段参考，不能当完整 5 分钟满速证明 |
| T10 | `7911/7913/7914/7915/7916`：`95.5%–98.1%` | `96.3% / 96.3%` | `10.1% / 4.3% / 24.5% / 55.2%` | 最接近“高活跃站点接近限流上限”的时点；P `7912` idle，`7917/7918` pending |
| T15 | 同五口：`88.0%–90.7%` | `92.5% / 92.5%` | 四口均约 `0.5%` | T15 活跃口仍接近上限，但不是全站全端口满速 |

T10 逐口可复核数字：

| 口 | 状态 | 5 分钟启动/完成 | 利用率 |
|---|---|---:|---:|
| P `7911` | running | `182/182` | Ajax `97.1%` |
| P `7913` | running | `184/184` | Ajax `98.1%` |
| P `7914` | running | `179/179` | Ajax `95.5%` |
| P `7915` | running | `183/183` | Ajax `97.6%` |
| P `7916` | running | `183/183` | Ajax `97.6%` |
| D `7907` | running | `361/361` | `96.3%` |
| D `7908` | running | `361/360` | `96.3%` |
| P `7912` | idle | `0` | `0%` |
| P `7917/7918` | pending | `0` | `0%` |

### 5.3 历史出口事实

- `T10.json` 中 P `7911–7918` 均有 `exitConflict: null`、`isolation: "unique"`，但 `7912` 仍 idle，`7917/7918` 仍 pending；说明“出口唯一”是必要资格，不等于已获 Cookie、监听健康或当前可派。
- D `7907/7908` 在 T10 均为 running，证明 `7562eb7` 的调度代码能同时使用两个已合格 D 出口。
- T10 P 五口的 5 分钟成功请求接近 187.5 次理论上限，且各口无 429、无活动冷却，支持“限流时钟按设计连续启动”的判断。

### 5.4 历史证据限制

历史报告明确说明：没有服务端发送回执、逐请求响应时间、逐代理连接占用或等待时长分解；窗口启动数是以 `port_observation` attempt/完成态代理计算的观测利用率，不是外站确认的发送次数。因此，本报告不能独立证明每个 HTTP 请求都真实从指定代理发出，也不能由单次窗口反推长期吞吐。

## 6. 当前生产只读采样事实

### 6.1 报告

- `artifacts/B03/circle-y123-20261218/report-group-prod-t0-t15-sampling.md`
- `artifacts/B03/circle-y123-20261218/prod-t0-t15-sampling/analysis-port-tables-zh.md`
- `artifacts/B03/circle-y123-20261218/report-group-network-ports-check.md`
- 原始快照：`artifacts/B03/circle-y123-20261218/prod-t0-t15-sampling/raw/t{0,10,15}-dashboard-ports.json`

### 6.2 P/D/Y 当前状态

| 来源/端口 | T+0 | T+15 | 当前判定 |
|---|---|---|---|
| P `7911` | running，5m ok `175` | running，5m ok `171` | 活跃，出口唯一 |
| P `7912` | running，`175` | running，`178` | 活跃，出口唯一 |
| P `7913` | running，`173` | running，`177` | 活跃，出口唯一 |
| P `7914` | running，`173` | running，`177` | 活跃，出口唯一 |
| P `7915` | pending，`0` | pending，`0` | 有监听；T+15 `conflictWith=7914` |
| P `7916` | pending，`0` | pending，`0` | 有监听；T+15 `conflictWith=7913` |
| P `7917` | pending，`0` | pending，`0` | 有监听；T+15 `conflictWith=7912` |
| P `7918` | pending，`0` | pending，`0` | 有监听；T+15 `conflictWith=7913` |
| D `7907` | running，`359` | running，`369` | 当前唯一运行 D 口 |
| D `7908` | pending，`0` | pending，`0` | 数据库启用，但无本机监听/本次运行观测 |
| Y `8377` | running，`148` | running，`15` | 当前唯一运行 Y 口 |
| Y `8388–8390` | pending，`0` | pending，`0` | 数据库启用，但无本机监听/本次运行观测 |

当前 T15 按同一公式粗算：P 四个活跃口约 `91.2%–94.9%`，D `7907` 约 `98.4%`（另有 1 个在途），Y `8377` 约 `4.0%`。因此当前高活跃口仍接近理论上限，下降的是可用口数量而不是已运行口的调度间隔。

### 6.3 本机监听与 Clash 配置事实

`report-group-network-ports-check.md` 的只读核查显示：

- `7911–7918` 均有本机 TCP 监听；但 `7915–7918` 与其它 P 口使用相同出口 IP，不能登记为唯一出口。
- `7908`、`8388`、`8389`、`8390` 在数据库 `site_port` 仍有 `enabled=1`，但本机无 TCP 监听，当前 Clash 配置也没有这些监听定义。
- `/api/dashboard/ports` 的 `pending` 不是单纯“端口未监听”：`7915–7918` 是出口冲突导致 `routingConfirmed=false`；`7908/8388–8390` 是数据库逻辑路由存在但运行时无监听、无本次观测。

## 7. 端口配置、路由、冲突与调度逐项对照

### 7.1 静态配置与间隔

| 项目 | `7562eb7` | 当前 `HEAD` | 结论 |
|---|---|---|---|
| P 候选口 | `7911–7918` | `7911–7918` | 无变化 |
| D 默认辅助口 | `7907` | `7907` | 无变化 |
| Y 默认辅助口 | `8377` | `8377` | 无变化 |
| 其它站点默认口 | `7897` | `7897` | 无变化 |
| P Ajax 最短间隔 | `1600ms` | `1600ms` | 无变化 |
| P 大批图片间隔 | `1000ms` | `1000ms` | 无变化 |
| D/Y/S 间隔 | `800ms` | `800ms` | 无变化 |
| G/R34 等间隔 | `300ms` / `1000ms` 等 | 同左 | `docs/site-rate-limits.md` 和 `request-interval.js` 无变化 |

### 7.2 站点路由与独立队列

- `site-ports.js:13-16` 的 `defaults()` 仍按 P、D/Y 辅助口、其它 `7897`、直连源 `0` 决定默认路由。
- `site-ports.js:22-27` 仍使用 `queues = new Map()`、`rule34Start`、`rule34Catalogs`；`signal(source)` 按站点独立调度。
- `site-ports.js:63-110` 仍按优先级、端口最短间隔、冷却和 R34 全站时钟选择端口；`busy` 只参与同可用口的排序，不作为普通通用槽数闸门。
- `site-ports.js:203-223` 当前新增的 `onQueued` 只让调用方在队列作业被授槽或清除时让位/恢复，不改变 `usable()`、端口候选、最短间隔或授槽选择。

### 7.3 出口冲突检测

以下路径在 `7562eb7` 与当前之间没有实质变化：

1. `site-ports.js:51-53` 的 `usable()` 只把固定默认口或已取得 `lane.ip` 的动态口列为可路由，并对 D 要求 Cookie。
2. `site-ports.js:122-152` 启动动态口时把 `occupied` 传给启动器；失败会清除 lane IP、退役端口代理并重试。
3. `site-node.js:17-35` 调用 `preferPixivNodes`，以 `taken/occupied` 去重，最终要求 `plan.has(port)`，否则抛出 `no_unique_exit`。
4. `pixiv-node-ranking.js:24-50` 用 `assigned` 与 `occupied` 双重阻止相同出口 IP 被多个端口分配。
5. `port-pool.js:63-108` 仍执行监听、Cookie、资源访问、出口健康、隔离、冷却六项资格检查，并由 `exitOwner()` 和 `exitSharedWithOtherAccount()` 检查出口归属。
6. `port-observer.js:180-198` 仍以 `pool.exitOwner(ip, port)` 判定冲突，冲突时写 `conflictWith` 证据且不登记出口；无冲突才调用 `setExitMapping(port, ip)`。
7. `port-observer-query.js` 的 `deriveStatus()` 仍在 `routingConfirmed === false` 或未登记出口时返回 pending。

因此，当前 `7915–7918` 的冲突不是 `7562eb7` 之后新增的冲突算法；是当前运行时 Clash/节点实际出口输入让旧规则得出了更多冲突。

### 7.4 调度器差异

| 文件 | `7562eb7..HEAD` 变化 | 是否改变端口吞吐规则 |
|---|---|---|
| `site-ports.js` | 新增 `onQueued` 作业交接；+12/-2 | 否 |
| `site-network.js` | 传递 `onQueued`；+2/-2 | 否 |
| `port-pool.js` | detail 类型也创建 recorder；+2/-1 | 否 |
| `engine.js` | 队列快照缓存、firstOnly/incomplete 事实、重绑定/重扫让位等；+70/-13 | 否，未改变端口上限/间隔 |
| `task-drain.js` | archived/firstOnly 过滤、导入中保护；+3/-2 | `queuedPerPort` 仍为 3，未改端口容量 |
| `scheduler.js` | firstOnly 元数据与边界缓存；+19/-5 | 否 |
| `gallery-process.js` | 空闲 Python 会话上限 `24→4`、复用键扩大、worker 错误传递；+17/-4 | 非端口/出口规则 |
| `port-observer.js` | 历史窗口装载、运行前快照、queued 状态等 | 未改 exit-check/冲突登记链 |

`7562eb7..HEAD` 的关键文件统计：

```text
src/server/crawl/engine.js             | 83 ++++++++++++++++++++++++++++------
src/server/crawl/scheduler.js          | 24 ++++++++--
src/server/crawl/task-drain.js         |  5 +-
src/server/platform/gallery-process.js | 21 +++++++--
src/server/platform/port-pool.js       |  3 +-
src/server/platform/site-ports.js      | 14 +++++-
src/server/wiring/site-network.js      |  4 +-
7 files changed, 125 insertions(+), 29 deletions(-)
```

## 8. 关键源码对照

### 8.1 `7562eb7..HEAD`：`site-ports.js`、`site-network.js`、`port-pool.js`

以下保留 Git diff 的完整上下文，展示唯一实质改动是 recorder 条件：

```diff
diff --git a/src/server/platform/port-pool.js b/src/server/platform/port-pool.js
index 978eb69..209918a 100644
--- a/src/server/platform/port-pool.js
+++ b/src/server/platform/port-pool.js
@@ -128,161 +128,162 @@ export function createPortPool({ now = () => Date.now(), candidates = () => LIMI
     const ajax = waiters.some(({ task }) => task.kind === 'ajax');
     const batch = waiters.some(({ task }) => task.kind === 'image' && batchImage(task));
     for (const state of ports.values()) {
       if (state.cooldownUntil > at) next = Math.min(next, state.cooldownUntil);
       if (ajax && state.nextAjaxStart > at) next = Math.min(next, state.nextAjaxStart);
       const imageStart = nextBatchStart(state);
       if (batch && imageStart > at) next = Math.min(next, imageStart);
     }
     if (!Number.isFinite(next)) return;
     cooldownTimer = setTimeout(() => {
       cooldownTimer = null;
       arbitrate();
     }, Math.max(0, next - now()));
     if (!ajax) cooldownTimer.unref?.();
   }

   function portAvailableForTask(s, task, at = now()) {
     if (!s.qualified || task.excludePorts?.includes(s.port)) return false;
     if (at < s.cooldownUntil) return false;
     if (task.accountUids && !task.accountUids.includes(s.cookieAccountUid)) return false;
     if (task.accountUid != null && s.cookieAccountUid !== task.accountUid) {
       return task.usePortIdentity && Boolean(s.cookies);
     }
     return true;
   }

   function hasQualifiedPort(accountUid) {
     return [...ports.values()].some((state) => state.qualified && state.cookieAccountUid === accountUid);
   }

   function eligible(s, task, at = now()) {
     return portAvailableForTask(s, task, at) && at >= earliestStart(s, task);
   }

   function batchImage(task) {
     return task.batch || task.batchCount > LIMITS.IMAGE_LARGE_BATCH_MIN_SIZE;
   }

   function grant(task, s) {
     if (task.kind === 'image') {
       s.imageSlots += 1;
       if (batchImage(task)) s.lastLargeImageStart = now();
       return;
     }
     s.ajaxInFlight += 1;
     s.nextAjaxStart = nextAjaxStart(now());
   }

   function releaseSlot(task, s) {
     if (task.kind === 'image') s.imageSlots -= 1;
     else s.ajaxInFlight -= 1;
     arbitrate();
   }

   // 请求链结算唯一入口：429 冷却必须先登记，再释放槽位并仲裁下一槽；否则已排队的
   // 消费者会在冷却生效前拿到同一口（F-04）。成功事实也只在此登记。
   function settleGrant(task, s, result) {
     const outcome = result === undefined ? null : (result?.outcome ?? (result?.ok ? 'ok' : 'error'));
     let retryAfterMs = 0;
     if (outcome === 'http_429') {
       const waitMs = parseRetryAfterMs(result?.retryAfter, now()) || 60000;
       for (const peer of ports.values()) {
         if (peer === s || peer.cookieAccountUid === task.accountUid) markRateLimited(peer.port, waitMs);
       }
       // 消费者拿到的重试期限＝本池冷却事实的剩余量（只延长语义下可能与本次 Retry-After 不同）。
       retryAfterMs = Math.max(0, s.cooldownUntil - now());
     } else if (outcome === 'ok') {
       recordSuccess(s.port, task.accountUid);
     }
     releaseSlot(task, s);
     return retryAfterMs > 0 ? { outcome, retryAfterMs } : { outcome };
   }

   function makeGrant(waiter, s) {
     let released = false;
     const granted = { ...waiter.task, accountUid: s.cookieAccountUid };
     return {
       port: s.port,
       accountUid: s.cookieAccountUid,
       cookies: s.cookies,
-      recorder: granted.kind === 'image' ? recorder?.({ ...granted, source: 'P' }) : undefined,
+      recorder: (granted.kind === 'image' || granted.category === 'detail')
+        ? recorder?.({ ...granted, source: 'P' }) : undefined,
       release(result) {
         if (released) return { outcome: null };
         released = true;
         return settleGrant(granted, s, result);
       },
     };
   }
```

```diff
diff --git a/src/server/platform/site-ports.js b/src/server/platform/site-ports.js
index 2a82d8e..a98407b 100644
--- a/src/server/platform/site-ports.js
+++ b/src/server/platform/site-ports.js
@@ -130,133 +130,143 @@ export function createSitePorts({ db, credentials, wake, qualify, pool, launch,
       if (!current() || occupied(ip)) return false;
       lane.ip = ip;
       lane.at = Date.now();
       lane.state = 'ready';
       delay = 60000;
       changed(port).catch(console.error);
       return true;
     },
   }).catch(error => {
     if (!current()) return;
     console.warn('site listener unavailable', source, port, error.code ?? error.message);
     retirePortAgent(port);
     lane.state = 'failed';
     if (lane.ip && source === 'P') pool.setExitMapping(port, null);
     delete lane.ip;
     const retry = setTimeout(() => {
       if (current()) start(source, port, Math.min(delay * 2, 30 * 60000));
     }, delay);
     retry.unref?.();
     lane.abort.signal.addEventListener('abort', () => clearTimeout(retry), { once: true });
     signal();
     wake();
   });
 }
 function savedUid(source, port) {
   return binding.get(source, port)?.account_uid ?? null;
 }
 function link(source, port, uid, bind) {
   const account = db.prepare(`SELECT a.id, a.status FROM platform_account a
     JOIN gallery_account_health g ON g.account_id=a.id JOIN platform_credential c ON c.account_id=a.id
     WHERE a.platform=? AND a.account_uid=?`).get(source, uid);
   if (!account || (bind && account.status !== 'active')) throw notFound('account_not_found');
   if (bind) {
     const result = db.prepare(`INSERT INTO site_port(source,port,enabled,gallery_account_id) VALUES(?,?,1,?)
       ON CONFLICT(source,port) DO UPDATE SET gallery_account_id=excluded.gallery_account_id,
         gallery_note=CASE WHEN gallery_account_id IS NULL THEN '' ELSE gallery_note END
       WHERE gallery_account_id IS NULL OR gallery_account_id=excluded.gallery_account_id`).run(source, port, account.id);
     if (!result.changes) throw conflict('port_account_occupied');
   } else if (!db.prepare(`UPDATE site_port SET gallery_account_id=NULL, gallery_note='' WHERE source=? AND port=? AND gallery_account_id=?`)
     .run(source, port, account.id).changes) throw conflict('port_account_changed');
   return bind ? { bound: true } : { loggedOut: true };
 }
 function edit({ source, port } = {}, enabled, bind) {
   if (!sources().includes(source) || !Number.isInteger(port) || port < (defaultsToDirect(source) ? 0 : 1) || port > 65535) throw badRequest('invalid_site_port');
   const fixed = defaults(source).includes(port);
   if (enabled && (list(source).includes(port) || (!fixed && (port === 7897 || accountSourceAtPort(port) ||
       rows.some(row => row.enabled && row.port === port))))) {
     throw conflict('port_occupied');
   }
   if (!enabled && !list(source).includes(port)) throw notFound('site_port_not_found');
   const row = { source, port, enabled: Number(enabled) };
   withTransaction(db, () => {
     db.prepare('INSERT OR REPLACE INTO site_port(source,port,enabled) VALUES(?,?,?)').run(source, port, row.enabled);
     bind?.();
     if (!enabled && accountSource(port)) unbind(port);
   });
   const previous = rows.find(item => item.source === source && item.port === port);
   if (previous) Object.assign(previous, row);
   else rows.push(row);
   if (enabled) {
     if (!fixed) start(source, port);
     else changed(port).catch(console.error);
   } else {
     const lane = lanes.get(port);
     lanes.delete(port);
     lane?.abort.abort();
     if (source === 'P') pool.setExitMapping(port, null);
     if (port && port !== 7897) retirePortAgent(port);
     signal();
   }
   if (!enabled || !fixed) wake();
   return { source, port };
 }
 function run(source, request, options = {}) {
   return new Promise((resolve, reject) => {
     const rule34Catalog = source === 'R34' && options.category === 'catalog';
     const interval = requestInterval(source);
     const catalogLimit = options.category === 'catalog' && !rule34Catalog && interval
       ? source === 'BILIBILI' ? 1 : Math.max(3, Math.ceil(3000 / interval)) : 0;
     if (!queues.has(source)) queues.set(source, { pending: new Set() });
-    queues.get(source).pending.add({ source, request, options, resolve, reject, rule34Catalog, catalogLimit });
-    signal(source);
+    const job = { source, request, options, resolve, reject, rule34Catalog, catalogLimit };
+    const { pending } = queues.get(source);
+    function enqueue() {
+      pending.add(job);
+      options.onQueued?.(() => {
+        // Deletion is the hand-off. Once granted the route owns completion.
+        if (!pending.delete(job)) return null;
+        return resume => resume ? enqueue() : resolve({ ok: false, outcome: 'cleared' });
+      });
+      signal(source);
+    }
+    enqueue();
   });
 }
 async function execute({ source, request, rule34Catalog, catalogLimit }, port, now) {
   const state = routeState(source, port);
   try {
     const accountUid = savedUid(source, port);
     const route = port === 0 ? { kind: 'direct' } : { kind: 'port', port };
     const result = await request(accountUid ? { ...route, accountUid } : route);
     if (result?.outcome === 'http_429' || result?.status === 429) {
       const at = Date.now();
       const delay = retryDelayFor429(result.retryAfter ?? result.headers?.retryAfter, at);
       const until = Math.max(state.cooldown, at + delay);
       state.cooldown = until;
       return { ...result, retryAfterMs: until - at };
     }
     if (result?.outcome === 'timeout' || result?.errorKind === 'timeout') {
       // [选择] 一个实测超时周期内优先健康口，全部繁忙仍可用此口。
       const end = Date.now();
       state.slowUntil = end + (end - now);
     }
     return result;
   } finally {
     state.busy--;
     if (rule34Catalog) rule34Catalogs--;
     if (catalogLimit) state.catalogs--;
     signal(source);
   }
 }
 return {
   list, accountSource, changed, run, queued, sources, savedUid, link,
   add: (body, bind) => edit(body, true, bind), remove: body => edit(body, false),
   capacity: source => usable(source).length,
   pixiv: () => usable('P'),
   original: () => list('P').filter(port => defaults('P').includes(port)),
   owner: ip => owner('P', ip),
   status: port => lanes.get(port)?.state,
   exit(port) {
     const lane = lanes.get(port);
     return lane?.ip ? { ip: lane.ip, at: lane.at } : null;
   },
   restore(signal) {
     for (const { source, port, enabled } of rows) {
       if (enabled && !defaults(source).includes(port) && sources().includes(source)) start(source, port);
     }
     signal.addEventListener('abort', () => {
       for (const lane of lanes.values()) lane.abort.abort();
       lanes.clear();
     }, { once: true });
   },
 };
 }
```

```diff
diff --git a/src/server/wiring/site-network.js b/src/server/wiring/site-network.js
index 14e85df..2ebf5e6 100644
--- a/src/server/wiring/site-network.js
+++ b/src/server/wiring/site-network.js
@@ -1,54 +1,54 @@
 import { createAccountLogin } from '../platform/accounts/login.js';
 import { createPortPool } from '../platform/port-pool.js';
 import { createSitePorts } from '../platform/site-ports.js';
 import { createSiteLauncher } from '../platform/site-node.js';
 import { createPixivPreference } from '../platform/pixiv-node-probe.js';
 import { createPlatformAccess } from './platform-clients.js';
 import { platformFactsFile, loginBoundFact, createLapseOf } from './login-facts.js';

 export function createSiteNetwork({ db, config, echoUrl, publish, journal, qualify, resume, wake, recorder }) {
   const access = createPlatformAccess(db, config, (port, source) =>
     sitePorts.accountSource(port) === source ? platformLogin.portCredentials(port) : null,
     port => sitePorts.accountSource(port), runSite);
-  async function runSite(site, request, category = 'catalog', onlyPort, { tierOf, ...observation } = {}) {
+  async function runSite(site, request, category = 'catalog', onlyPort, { tierOf, onQueued, ...observation } = {}) {
     try {
       const options = {
-        onlyPort, category,
+        onlyPort, category, onQueued,
         get tier() { return tierOf ? tierOf() : category === 'original' ? 'download' : 'background'; },
       };
       return await sitePorts.run(site, route => {
         const kind = category === 'catalog' || category === 'detail' ? 'ajax' : 'image';
         return request({ ...route, source: site, get tier() { return options.tier; },
           recorder: recorder?.({ kind, category, source: site, ...observation }) });
       }, options);
     } catch (error) {
       if (error.outcome !== 'no_eligible_port' || category === 'original') throw error;
       return { ok: false, outcome: error.outcome, errorKind: error.outcome, status: 0, headers: {} };
     }
   }
   const platformPool = createPortPool({ recorder, candidates: () => sitePorts.pixiv(), owner: ip => sitePorts.owner(ip) });
   const samples = new Map();
   const preferNodes = createPixivPreference(config.platformBaseUrl, { samples });
   const sitePorts = createSitePorts({
     db, pool: platformPool, wake, qualify, credentials: port => platformLogin.portCredentials(port),
     unbind(port) {
       access.platformRepo.deletePortAccount(port);
       platformLogin.cancelPortLogin(port);
     },
     launch: createSiteLauncher({ samples, echoUrl, origin: source => source === 'P' ? config.platformBaseUrl : access.platformClient(source).origin }),
   });
   const platformLogin = createAccountLogin({
     db, repo: access.platformRepo, credentialKey: access.credentialKey, publish,
     lapseOf: createLapseOf(platformFactsFile(config.dataDir)),
     onPortChanged: port => sitePorts.changed(port).catch(console.error),
     onBound(detail) {
       journal.append(loginBoundFact(detail.platform, detail.accountUid));
       if (detail.platform !== 'P') return sitePorts.changed(detail.port);
       return qualify(undefined, detail.port).catch(error => journal.append({
         type: 'port_qualification_failed', platform: detail.platform, accountUid: detail.accountUid,
         reason: String(error?.message ?? error),
       })).then(resume);
     },
   });
   return { ...access, platformPool, platformLogin, sitePorts, preferNodes };
 }
```

### 8.2 `7562eb7..HEAD`：`engine.js` 关键 hunk

下列 diff 省略与本核查无关的上下文，只保留端口/队列边界、任务让位和重扫认领相关变更；它们均不改变端口候选、限流间隔或出口冲突算法。

```diff
diff --git a/src/server/crawl/engine.js b/src/server/crawl/engine.js
index e7d46a6..f799991 100644
--- a/src/server/crawl/engine.js
+++ b/src/server/crawl/engine.js
@@ -35,90 +35,91 @@ export function createEngine({
     const state = {
+      ...(progress.firstOnly && { firstOnly: true }),
       account: progress.account ?? 0,
       record: progress.record ?? 0,
       facts: { ...(progress.facts ?? {}) },
     };
@@ -144,172 +145,228 @@ export function createEngine({
       async function processCatalog(a, factKey, records, start) {
+        // Reuse one queue snapshot for this task's work loop so each record
+        // boundary does not enumerate every queued task again.
+        let boundaryQueuedRows = [];
+        let competingRows = new Set();
+        let boundaryQueueCount = null;
+        let boundaryChecked = false;
+        let boundaryYield = false;
         for (let r = start; r < records.length; r += 1) {
...
-          if (yielding || scheduler.atBoundary(current, {
-            competes: other => other.artist_id !== task.artist_id && !waitingForPort.has(other.id)
-              && pendingGroups(accountsOf(other.artist_id), JSON.parse(repository.getTask(other.id).progress_json ?? '{}'))
-                .has(accounts[a].platform),
-            defer: true,
-          })) {
+          if (yielding) {
+            yielding = true;
+            return;
+          }
+          const queuedCount = task.tier === 1
+            ? 0
+            : repository.countTasksByStatus(['queued']).queued;
+          if (!boundaryChecked || queuedCount !== boundaryQueueCount) {
+            boundaryQueuedRows = task.tier === 1
+              ? []
+              : repository.queuedPriorities(undefined, task.tier);
+            competingRows = new Set(boundaryQueuedRows
+              .filter(other => other.artist_id !== task.artist_id && !waitingForPort.has(other.id))
+              .filter(other => pendingGroups(
+                accountsOf(other.artist_id),
+                JSON.parse(other.progress_json ?? '{}'),
+              ).has(accounts[a].platform))
+              .map(other => other.id));
+            boundaryQueueCount = queuedCount;
+            boundaryChecked = true;
+            boundaryYield = scheduler.atBoundary(current, {
+              competes: other => competingRows.has(other.id),
+              defer: true,
+              queuedRows: boundaryQueuedRows,
+            });
+          } else {
+            boundaryYield = scheduler.atBoundary(current, {
+              cachedResult: boundaryYield,
+              defer: true,
+              queuedRows: boundaryQueuedRows,
+            });
+          }
+          if (boundaryYield) {
             yielding = true;
             return;
           }
...
-        state.facts[factKey] = exhaustedFact(state.facts[factKey], { processed: records.length });
+        const fact = exhaustedFact(state.facts[factKey], { processed: records.length });
+        if (records.some(record => record.pagesPending || record.onlineValidDetail === false)) fact.incomplete = true;
+        state.facts[factKey] = fact;
         await persist();
       }
...
       const finished = await stage('save', () => repository.transaction(() => {
         if (repository.getTask(task.id).status === 'failed_terminal') return false;
+        // 取数期间可能又绑定账号。保留已完成游标，回队后只领取尚未走完的账号。
+        if (rescanId == null && pendingGroups(accountsOf(task.artist_id), state).size) {
+          repository.updateTask(task.id, { status: 'queued' });
+          return false;
+        }
+        for (const account of accounts) {
+          const fact = state.facts[facts.keyOf(account)];
+          if (account.first_full_done === 0 && fact?.exhausted && !fact.incomplete && fact.outcome === 'ok') {
+            repository.setAccountFirstFullDone(account.id, true, account);
+          }
+        }
         scheduler.complete(task.id);
         if (rescanId != null) repository.updateRescan(rescanId, { status: 'done' });
         return true;
       }));
...
   async function enqueueRescan(artistId) {
     if (isImportPending()) return;
     const jobs = [];
-    for (;;) {
-      const entry = repository.claimNextRescan(artistId);
-      if (!entry) break;
-      jobs.push(runEntry(entry));
+    const claimed = Promise.withResolvers();
+    try {
+      while (!isImportPending()) {
+        const entry = repository.claimNextRescan(artistId);
+        if (!entry) break;
+        jobs.push(runEntry(entry, claimed.promise).then(() => null, reason => ({ reason })));
+        await new Promise(setImmediate);
+      }
+    } finally {
+      claimed.resolve();
     }
-    await Promise.all(jobs);
+    const failed = (await Promise.all(jobs)).find(Boolean);
+    if (failed) throw failed.reason;
   }

-  async function runEntry(entry) {
+  async function runEntry(entry, claimed) {
     for (let attempt = 0; ; attempt++) {
       await executeRescanEntry(entry);
       if (repository.getRescan(entry.id).status !== 'failed_retryable') break;
       if (attempt || isImportPending()) {
+        // A failed item must not be re-claimed by the same sweep during a yield.
+        await claimed;
         repository.updateRescan(entry.id, { status: 'queued' });
         break;
       }
```

### 8.3 `task-drain.js` 与 `scheduler.js` 关键 hunk

```diff
diff --git a/src/server/crawl/task-drain.js b/src/server/crawl/task-drain.js
--- a/src/server/crawl/task-drain.js
+++ b/src/server/crawl/task-drain.js
@@ -1,69 +1,70 @@
 export function pendingGroups(accounts, progress) {
   const pending = Array.from(accounts.keys()).filter(index => {
-    const { platform, accountUid } = accounts[index];
+    const { platform, accountUid, status, first_full_done } = accounts[index];
+    if (status === 'archived' || (progress.firstOnly && first_full_done)) return false;
     return !progress.facts?.[progressFactKey(platform, accountUid)]?.exhausted;
   });
   return Map.groupBy(pending, index => accounts[index].platform);
 }
...
   async function run() {
     const retried = new Set();
-    publishing.promoteSettledArtists();
+    if (!isImportPending()) publishing.promoteSettledArtists();
     for (;;) {
```

`task-drain.js` 的 `const queuedPerPort = 3` 在 `7562eb7` 与当前版本均未变化；上述改动只涉及归档/firstOnly 账号过滤和导入保护。

```diff
diff --git a/src/server/crawl/scheduler.js b/src/server/crawl/scheduler.js
--- a/src/server/crawl/scheduler.js
+++ b/src/server/crawl/scheduler.js
@@ -16,133 +16,147 @@
-    ensureTask({ roundId, artistId, scope }) {
+    ensureTask({ roundId, artistId, scope, firstOnly = false }) {
       const active = repository.findActiveTaskByArtist(artistId, roundId);
-      if (active) return { task: active, created: false };
+      if (active) {
+        if (scope !== 'full_history' || active.scope === scope) return { task: active, created: false };
+        const patch = { scope };
+        if (firstOnly && active.status === 'queued' && !active.progress_json) {
+          patch.progressJson = JSON.stringify({ firstOnly });
+        }
+        return { task: repository.updateTask(active.id, patch), created: false };
+      }
       const task = repository.createTask({
         roundId,
         artistId,
         tier: isSelected(artistId) ? 1 : 3,
         scope,
         now: clock(),
       });
-      return { task, created: true };
+      const queued = firstOnly ? repository.updateTask(task.id, { progressJson: JSON.stringify({ firstOnly }) }) : task;
+      return { task: queued, created: true };
     },
...
-    atBoundary(task, { competes = () => true, defer = false } = {}) {
+    atBoundary(task, {
+      competes = () => true, defer = false, queuedRows = null, cachedResult = undefined,
+    } = {}) {
       if (task.tier === 1) return false;
+      if (cachedResult !== undefined) {
+        if (cachedResult && !defer) stage('save', () => repository.updateTask(task.id, { status: 'yielding' }));
+        return cachedResult;
+      }
       const snapshot = selectionSnapshot?.();
       const selected = snapshot ? id => snapshot.has(id) : isSelected;
-      const higher = repository.queuedPriorities(snapshot, task.tier)
+      const higher = (queuedRows ?? repository.queuedPriorities(snapshot, task.tier))
         .some(row => reTier(row, selected, write => stage('save', write)) < task.tier && competes(row));
```

### 8.4 未变化的配置和出口冲突源码

`git diff --quiet 7562eb7..HEAD` 对以下文件返回 `0`：`limits.js`、`egress-ports.js`、`port-arbitration.js`、`site-node.js`、`pixiv-node-probe.js`、`pixiv-node-ranking.js`、`request-interval.js`、`request-lanes.js`、`request-clock.js`、`pixiv-ajax.js`、`docs/site-rate-limits.md`。关键当前源码如下。

```js
// src/server/platform/limits.js:1-7
export const LIMITS = Object.freeze({
  PORT_CANDIDATES: Object.freeze([7911, 7912, 7913, 7914, 7915, 7916, 7917, 7918]),
  MAX_ALTERNATE_PORTS: 4,
  AJAX_SLOW_BATCH_MIN_INTERVAL_MS: 1600,
  IMAGE_LARGE_BATCH_MIN_SIZE: 150,
  IMAGE_LARGE_BATCH_MIN_INTERVAL_MS: 1000,
});

// src/server/platform/egress-ports.js:3-16
export const AUXILIARY_SOURCE_PORTS = Object.freeze({ 7907: 'D', 8377: 'Y' });
// D -> 7907, Y -> 8377; P -> LIMITS.PORT_CANDIDATES; other sites -> 7897 in site-ports.js.
```

```js
// src/server/platform/site-ports.js:51-53, 122-142
function usable(source) {
  return list(source).filter(port => (defaults(source).includes(port) || lanes.get(port)?.ip) &&
    (source !== 'D' || credentials(port)?.cookies));
}
function start(source, port, delay = 60000) {
  const lane = { source, abort: new AbortController(), state: 'probing' };
  lanes.set(port, lane);
  const current = () => lanes.get(port) === lane;
  const occupied = ip => source === 'P' ? pool.exitOwner(ip, port) != null : owner(source, ip, port) != null;
  launch({ source, port, signal: lane.abort.signal, occupied,
    reserved: () => list(source).filter(value => value !== 0 && defaults(source).includes(value)),
    ready(ip) {
      if (!current() || occupied(ip)) return false;
      lane.ip = ip;
      lane.at = Date.now();
      lane.state = 'ready';
      changed(port).catch(console.error);
      return true;
    },
  }).catch(error => {
    if (!current()) return;
    console.warn('site listener unavailable', source, port, error.code ?? error.message);
    retirePortAgent(port);
    lane.state = 'failed';
    if (lane.ip && source === 'P') pool.setExitMapping(port, null);
    delete lane.ip;
    signal();
    wake();
  });
}
```

```js
// src/server/platform/site-node.js:17-35
const plan = await preferPixivNodes({
  controller, targets: [port], isCurrent: () => !signal.aborted,
  occupied: ip => taken.has(ip) || occupied(ip),
  async scan(names) {
    const results = await recentMeasurements(samples, options.targetUrl, names, () => scan(names, options, runtime));
    signal.throwIfAborted();
    await Promise.all(reserved().map(async fixed => {
      const result = await probe(echoUrl, { egress: { kind: 'port', port: fixed }, freshProxy: true, timeoutMs: 8000 });
      if (result.ok && result.status === 200 && !result.wrongEndpoint) taken.add(parseExitIp(result.body));
    }));
    return results;
  },
  async verify(target, expected) {
    const actual = await measure(source, target, options);
    return !signal.aborted && actual?.ip === expected.ip && ready(actual.ip);
  },
});
if (signal.aborted) return;
if (!plan.has(port)) throw Error('no_unique_exit');
```

```js
// src/server/platform/pixiv-node-ranking.js:24-50
const ranked = samples.filter(sample => sample.ip !== reservedIp).sort(compareNodes);
const assigned = new Set();
for (const port of ports) {
  const previous = initial.get(port).now;
  while (ranked.length && isCurrent(port)) {
    const group = (await controller.groups().catch(() => null))?.get(port);
    if (!isCurrent(port) || group?.type !== 'Selector' || group.now !== previous) break;
    const index = ranked.findIndex(({ name, ip }) => !assigned.has(ip) && !occupied?.(ip) && group.all.includes(name));
    if (index < 0) break;
    const [{ name, ip }] = ranked.splice(index, 1);
    const item = { ip, changed: name !== previous, rollback };
    if (item.changed) await controller.select(port, name);
    if (isCurrent(port) && (!verify || await verify(port, item))) {
      plan.set(port, item);
      assigned.add(ip);
      break;
    }
  }
}
```

```js
// src/server/crawl/port-observer.js:180-198
const owner = pool.exitOwner(ip, port);
if (owner != null) {
  record({
    port,
    kind: EXIT_CHECK_KIND,
    outcome: 'ok',
    nodeRef,
    exitIp: ip,
    verified: 0,
    detail: { conflictWith: owner, error: `exit ip already owned by port ${owner}` },
  });
  return { port, registered: false, ip, conflictWith: owner };
}
if (!cached) cache.save(port, ip, nodeRef);
pool.setExitMapping(port, ip);
record({ port, kind: EXIT_CHECK_KIND, outcome: 'ok', exitIp: ip, verified: 1, nodeRef, detail: cached ? { cached: true } : undefined });
return { port, registered: true, ip };
```

### 8.5 `29b9c4f` 引入满速时钟的关键变化

该提交的关键不是“把槽数调大”，而是把 `eligible()` 从按通用并发槽数阻塞，改为按最短起始间隔授槽；`grant()` 仍保留计数用于观测/排序，但不再把计数作为通用硬阻塞。关键 hunk 如下：

```diff
@@ -97,166 +92,167 @@
   function eligible(s, task, at = now()) {
-    if (!portAvailableForTask(s, task, at)) return false;
-    if (at < earliestStart(s, task)) return false;
-    if (task.kind === 'image') return s.imageSlots < LIMITS.IMAGE_SLOTS_PER_PORT;
-    return s.ajaxInFlight < LIMITS.AJAX_CONCURRENCY_PER_PORT
-      && (task.batchCount <= LIMITS.AJAX_SLOW_BATCH_MIN_SIZE || s.ajaxSlowInFlight < LIMITS.AJAX_SLOW_BATCH_MAX_OVERLAP);
+    return portAvailableForTask(s, task, at) && at >= earliestStart(s, task);
+  }
+
+  function batchImage(task) {
+    return task.batch || task.batchCount > LIMITS.IMAGE_LARGE_BATCH_MIN_SIZE;
   }
...
       pending.delete(job);
+      const deadline = now + requestInterval(job.source);
+      if (job.source === 'R34') rule34Start = deadline;
+      else state(port).nextStart = deadline;
       state(port).lastUsed = ++turn;
       state(port).busy++;
```

`29b9c4f` 同时新增 `docs/site-rate-limits.md`，写明 P Ajax `1600ms/口`、P 批量图片 `1000ms/口`、D/Y/S `800ms/口`、G `300ms/口`、R34 全站 `1000ms` 等。后续 `d595691` 把 `site-ports.js` 的共享 `pending` 改为 `queues = new Map()`，`signal(source)` 为每个站点独立计算端口和定时器，避免一个站点的排队/冷却占用其他站点的调度队列。`7562eb7` 的采样正是这些机制合入后的版本。

## 9. 归因边界与未决事项

1. **“满速”是观测利用率，不是外站发送回执。** 历史与当前报告都没有逐 HTTP 发送回执或逐代理连接占用，因此只能说“启动/完成窗口接近配置理论上限”，不能把它升级为“所有请求均按指定出口完成”。
2. **当前端口减少的直接原因有当前运行时证据。** `7915–7918` 有监听但出口冲突；`7908/8388–8390` 无监听。由于 `7562eb7..HEAD` 的候选口、间隔和冲突算法无变化，不能把当前 pending 数量直接归因为调度代码退化。
3. **不能仅凭单次采样断言长期容量。** T5/T10/T15 的队列、429、事件循环和任务供给会变化；本报告只比较相同公式下的采样事实，不把 T10 峰值外推为持续吞吐。
4. **需要产品裁决的字面冲突。** 当前 `docs/site-rate-limits.md` 的“取消每口三槽/慢批重叠”与 Grill `G-CAND-98/99` 旧文本存在字面冲突；`G-CAND-98` 还写有慢批 1.8 秒而当前文档/代码为 1600ms。本轮只记录差异，不修改规则、不修改源码。
5. **没有证据要求恢复“八口同时活跃”。** 规则允许最多 8 个候选，实际可用可少于 8；出口 IP 不足时按 `G-CAND-251` 必须不可用/待确认。后续若要让 `7915–7918` 恢复，需先解决 Clash/上游节点到真实出口的唯一映射，而不是放宽冲突检测。

## 10. 证据路径索引

- Grill：`_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`
- 旧 Grill：`_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F14.json`
- 维护台账：`artifacts/B03/circle-y123-20261218/pending-user-requirements-20261219.md`
- 历史满速版本报告：`artifacts/B05/live-7562eb7-20261217-234019/report-delta.md`
- 历史复核：`artifacts/B05/live-7562eb7-20261217-234019/report-review.md`
- 历史原始采样：`artifacts/B05/live-7562eb7-20261217-234019/T5-summary.json`、`T10.json`、`T10-summary.json`、`T15.json`、`T15-summary.json`
- 更早“合格端口饱和”报告：`artifacts/closing-final/astra-saturate-ports.md`
- 当前 T0/T10/T15 报告：`artifacts/B03/circle-y123-20261218/report-group-prod-t0-t15-sampling.md`
- 当前端口表：`artifacts/B03/circle-y123-20261218/prod-t0-t15-sampling/analysis-port-tables-zh.md`
- 当前网络/监听核查：`artifacts/B03/circle-y123-20261218/report-group-network-ports-check.md`
- 当前原始端口快照：`artifacts/B03/circle-y123-20261218/prod-t0-t15-sampling/raw/t0-dashboard-ports.json`、`t10-dashboard-ports.json`、`t15-dashboard-ports.json`
- 当前限流文档：`docs/site-rate-limits.md`
- 当前关键源码：`src/server/platform/site-ports.js`、`src/server/wiring/site-network.js`、`src/server/platform/port-pool.js`、`src/server/platform/site-node.js`、`src/server/platform/pixiv-node-ranking.js`、`src/server/crawl/port-observer.js`、`src/server/crawl/engine.js`、`src/server/crawl/task-drain.js`、`src/server/crawl/scheduler.js`

