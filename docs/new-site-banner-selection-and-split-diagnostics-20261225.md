# 新站入流提醒横幅、画师自动叠加勾选与逆流茶会 Y 账号未剥离问题诊断文档

- 日期：2026-12-25
- 排查范围：前端瀑布流提醒横幅（`NewSiteBanner`）、设置抽屉（`SettingsDrawer`）、画师勾选集合（`artist_selection`）、身份自动剥离（`splitLocal` / `detachCatalogAccount`）
- 证据来源：源码静态审计 + 本地运行实例只读探测（`http://127.0.0.1:3001`）+ `.data/r275.db` 只读查询 + `.data/perf-diagnostics/runtime.ndjson`

---

## 一、新站入流提醒横幅（`NewSiteBanner`）无法关闭、范围偏差与计数失真

### 1.1 现象
瀑布流顶部横幅提示：`新站点刚入流 30 张作品（来源：D）`，右侧三个按钮为 `只看新站图`、`刷新全部`、`标为已看`。用户点击任意按钮后横幅均不关闭，且功能效果存疑。

### 1.2 代码与实测根因

1. **「刷新全部」按钮根本没有关闭横幅的逻辑**
   - 位置：`src/web/waterfall/WaterfallPage.vue:396-398`
   - 逻辑：仅调用 `this.refreshChannel.refresh()`，既未修改横幅可见状态，也未对当前新站水位执行确认（ack）。

2. **「只看新站图」不会关闭横幅，且存在 `30 vs 2` 的严重计数/过滤口径分裂**
   - 位置：`src/web/waterfall/WaterfallPage.vue:390-392`、`src/server/waterfall/new-site-ack.js:61-74`、`src/server/waterfall/released-facts.js:23-31`、`src/server/waterfall/new-site-filter.js`
   - 交互行为：点击后调用 `setNewSiteOnly(true)`，横幅仅切换为二态条（`仅看新站图（含完整相似簇）`），不会消失，并请求 `GET /api/waterfall?strict=lenient&newSiteOnly=1`（实测耗时 **15,343 ms**）。
   - **30 张 vs 2 张的根因**：
     - 横幅计数（`new-site-ack.js:61-74`）统计的是 `crawl_work` 表中满足 `initial_site = 1` 的去重 `work_id` 数量：当前为 `929`（8 张）+ `930`（22 张）= **30 张**。
     - 瀑布流查询（`released-facts.js:23-31` `listReleased`）按 `work_id` 去重时，只保留**最早**的一条发布记录。查 `.data/r275.db` 发现，这 30 张作品里有 **28 张**此前已有 `P` 站 `initial_site = 0` 的更早发布记录（例如 `work_id = 364469` 同时有 `P: initial_site=0` 和更晚的 `D: initial_site=1`）。
     - 于是 `listReleased` 把这 28 张作品的 `card.initialSite` 置为 `0`，随后 `applyNewSiteFilter` 将它们全部过滤掉，导致点「只看新站图」实际只返回 **2 张**（来自 `929`、`930`）。

3. **「标为已看」按钮功能说明与失效原因**
   - **原本设计意图**：点击后调用 `POST /api/waterfall/new-site/ack`，将 `artist_new_site_ack(artist_id, ack_released_at)` 表中该画师的水位推进到本批新站图的最大 `released_at`；此后统计只算 `released_at > ack_released_at` 的更新入流，用来“标记当前这批新站图已读，后续有新图再弹”。
   - **当前体感无效的原因**：
     - `WaterfallPage.vue:399-419` 在 `POST /api/waterfall/new-site/ack` 返回后，**既不乐观隐藏横幅也不主动调用 `panel.refresh()`**，完全依赖服务端 SSE 推送 `panel-changed` 再触发 `GET /api/artist-panel`（实测耗时 **3,933–5,611 ms**）；
     - `src/server/wiring/fast-shell.js:6-16` 的 `FAST_API_KEYS` 未包含 `POST /api/waterfall/new-site/ack`，高负载下易排队卡顿；
     - 查 `.data/r275.db` 的 `artist_new_site_ack` 表目前为 **0 行**，说明历史点击未成功生效或被慢请求/刷新打断。

4. **横幅统计范围越界（非当前浏览画师也混入）**
   - 位置：`src/web/waterfall/new-site-api.js:33-35`
   - 当浏览器 URL 为 `http://127.0.0.1:3001`（无单画师路由锚点，`viewingArtistId === null`）时，横幅会聚合 `artist_selection` 中**全部已勾选画师**的新站计数。

### 1.3 已确定的最终交互与修复方案（两段式状态流转）
- **核心职责边界（解耦心智负担）**：
  - **全图源主视图**只按作品发布时间排序与既有筛选规则展示；现有 `src/server/waterfall/filter.js:79-85` 已对新站图做过豁免（`firstReleasedAt > marker.updatedAt` 的新站老图会越过既有 DPY 标记点直接露出在全图源中，重设标记点时 `dpy/repository.js:105` 同步推进水位），因此**后台画师即使已设过 DPY 标记点，切过去也会直接看到露出的新站图，无需再弹横幅**。
  - **新站提醒与 `newSiteOnly`** 单纯作为 **「正在深翻页时的防漏补看入口」**；`artist_new_site_ack` **只管这份补漏提醒是否还需要再弹，绝不干涉全图源的排序和显示**。
- **精确触发条件（彻底消除无意义弹窗）**：
  - **静默汇入（不弹横幅）**：
    - 未浏览的后台画师（无论是否设过 DPY 标记点，切过去直接看全图源即可，已打点画师靠 `filter.js:79-85` 自动豁免露出）；
    - 当前正在浏览但仍停留在开头页（`page === 1`）的画师，新站图直接静默汇入全图源。
  - **唯一弹横幅条件**：当前正在浏览该画师，**且已经翻到后面页码（`page > 1`）时**，突然有新站首次引入的新作品入流（避免新图插进已翻过的前面页码导致漏看）。
- **删除「标为已看」按钮**：水位推进（`POST /api/waterfall/new-site/ack`）改为内部静默机制，不再单独暴露按钮。
- **状态一：提醒态（顶部横幅）**
  - **定稿文案与按钮**：`新站（D）刚入流 N 张作品` + **`[只看新站]`** + **`[显示全部]`**。
  - **点击 `[显示全部]`**：横幅**立即关闭**（前端乐观隐藏），后台静默推进水位（`ack`），留在当前全图源继续浏览。
  - **点击 `[只看新站]`**：提醒横幅**立即收起**，记住当前页码后进入「筛选态」集中扫完这 N 张新站图；**此时暂不推进水位**，避免浏览中途刷新丢失筛选入口。
- **状态二：筛选态（轻量退出入口 + 页码恢复）**
  - **形态**：顶部不再展示提醒横幅，仅保留轻量筛选胶囊/极简提示条：`仅看新站（D）` + **`[返回全部]`**。
  - **点击 `[返回全部]`**：退出筛选并**直接恢复回进入「只看新站」前的全图源页码**继续往下翻，**同时后台静默推进水位（`ack`）**，确保返回后不会再次弹出提醒横幅。
- **范围收敛**：新站提醒仅对当前浏览的画师生效（不将后台其他勾选画师的新站入流混入当前页）。
- **统一计数与过滤口径**：横幅计数（`new-site-ack.js`）与瀑布流过滤（`released-facts.js` / `new-site-filter.js`）对齐为同一口径——**仅统计由新站首次引入的新作品**（老站已抓取过的重复作品不计入新站入流），实现所见即所得，消除“横幅报 30 张、点进去只剩 2 张”的割裂。
- **慢路径修复**：将 `POST /api/waterfall/new-site/ack` 加入 `FAST_API_KEYS`，前端乐观隐藏不再死等 SSE 往返。

---

## 二、多画师自动叠加勾选问题 & 新增设置项「导入画师时单独勾选」

### 2.1 现象与数据库实证
用户印象中只勾选了 `582`（`niliu_chahui` / 逆流茶会），但 `.data/r275.db` 的 `artist_selection` 表中实际存在 **7 条记录**：

| `artist_id` | 名称 | 说明 |
| --- | --- | --- |
| `582` | `niliu_chahui` | 用户主动勾选；`/api/waterfall` 第 1 页 40 张图中占 **39 张**（另 1 张为 `922 jyt`） |
| `926` | `sarena` | `pending_identity`，无账号 |
| `927` | `orange_maru` | `confirmed` |
| `928` | `bonnie` | `confirmed` |
| `929` | `zhenli_trigger` | `confirmed`，含 **8 张** D 新站图 |
| `930` | `lacia` | `confirmed`，含 **22 张** D 新站图 |
| `931` | `gogoco` | `confirmed` |

因为 `582` 作品量极大，第 1 页几乎全是逆流茶会，视觉上像单画师浏览，但后台实际上处于 7 画师混选状态，导致 `929` + `930` 的 30 张新站图被带进顶部横幅。

### 2.2 根因（多处建档/导入入口写死叠加勾选）
以下入口均硬编码 `selected: true` 或直接 `setSelection(artistId, true)`（非独占，持续向 `artist_selection` 追加）：
- `src/server/identity/binding.js:42`（识别完成 `finishIdentification` 时自动勾选）
- `src/server/identity/binding.js:270`（新建独立画师）
- `src/server/identity/link-import.js:61`（链接导入）
- `src/server/identity/repository.js:262`（本地文件夹建画师）
- `src/server/identity/societies.js:17`（创建社团归属画师）
- `src/server/identity/split-candidate.js:201`（候选拆分新建画师）

### 2.3 已确定的新增设置项方案
- **UI 位置**：设置抽屉 `src/web/shell/SettingsDrawer.vue`
- **定稿文案**：
  - 主标题：**`导入时仅勾选新画师`**
  - 小字说明：`开启后自动取消其他画师勾选；关闭则保持当前勾选不变`
- **控件形态**：右侧通用切换按钮，复用设置抽屉既有 Vuetify 开关组件 `<v-switch class="settings__switch" inset dense hide-details>`。
- **后端持久化**：在 `src/server/platform/ui-pref-catalog.js` 新增对应布尔偏好键，并纳入 `src/server/settings/preference-package.js` 可导出/导入偏好集合。
- **行为规则**：
  - **开启**：导入/新增画师时改为**仅勾选该新画师**（调用独占勾选 `exclusive = true`，清除其他旧勾选，不产生多画师混选）；
  - **关闭**：导入/新增画师时**不改动现有 `artist_selection`**（不再偷偷往当前勾选列表里叠加）。

---

## 三、`582`（逆流茶会）名下 3 个 Y 站账号未剥离问题排查

### 3.1 数据库现状（`.data/r275.db`）
`582`（`niliu_chahui`，本地目录 `niliu_chahui`）的 `account` 表中，目前仍同时挂着 **4 个 `status = 'active'` 的 Y 站账号**：

| `account.id` | `account_uid` | `display_name` | `binding_origin` | 当前关联状态 |
| --- | --- | --- | --- | --- |
| `2087` | `27459` | `niliu_chahui` | `manual` | 主账号（`retainedAccount` 锚点） |
| `965` | `33499` | `laoan` | `auto` | 已建出独立画师 `924 laoan`（`pending_identity`，目录下有 14 个文件）与 `pending` 候选 `id=1773`，且 `920 三千` 已绑 `D:175468 (laoan)`，但 `Y:33499` 仍绑在 `582` 上 |
| `964` | `43532` | `loran` | `auto` | 已建出独立画师 `925 loran`（`pending_identity`，目录下有 16 个文件）与 `pending` 候选 `id=1776`，但 `Y:43532` 仍绑在 `582` 上 |
| `966` | `33878` | `yue_(qtxyjiang)` | `auto` | 无独立目录，`582` 目录下尚有 2 张首署作品，仍绑在 `582` 上 |

此外，`582` 目录下还留有其他画师首署的本地文件未迁出：`meion`（`495`，3 张）、`aimee_(emi)`（`29`，6 张）、`oshin0_(zheng)`（未建档，1 张）。

### 3.2 规则判定复现（只读验证）
直接用项目模块 `retainedAccount`、`hasProfile`、`createMetadata`、`creditIndex` 对 `582` 执行只读复现，结果显示 **剥离条件 100% 满足**：
- 3 个冗余 Y 账号（`964`、`965`、`966`）均满足：`status = 'active'`、`binding_origin = 'auto'`、`hasProfile(db, 'Y', uid) === true`（`artist_profile_sync` Y 为 `generation = 5`）、`retainedAccount(repo, lib, account).id === 2087`；
- `582` 目录下 209 个 `present = 1` 本地文件中，**207 个已有完整分类站标签事实，0 个缺失（`missing = 0`，`incomplete = false`）**；
- 说明 `src/server/identity/credit-import.js:190-205` 的 `detachCatalogAccount` 逻辑一旦执行到 `582`，3 个 Y 账号本应立即剥离。

### 3.3 真正未执行的根因（运行时诊断实证）
检查 `.data/perf-diagnostics/runtime.ndjson` 最新活跃任务快照：
```json
{"id":173,"name":"startup.profile_refresh","elapsedMs":1138011,"detail":null},
{"id":174,"name":"startup.library_verify","elapsedMs":1138006,"detail":null},
{"id":177,"name":"startup.discover_pending","elapsedMs":1137511,"detail":{"artistId":928}}
```

1. **被 `startup.library_verify` 长耗时强阻塞，全量轮迟迟未启动**
   - `splitLocal` 仅在 `src/server/identity/startup-discovery.js:276` 中、且仅当 `!directOnly`（全量轮）时调用。
   - `startup-discovery.js:223` 中 `prepareFull()` 开头硬性等待：`if (indexed && !await indexed.ready) return [];`，其中 `indexed.ready` 即 `startup.library_verify`。
   - 当前进程启动后 `startup.library_verify` 已持续运行 **1,138 秒（约 19 分钟）仍未结束**，因此全量轮根本未能启动，`startup.discover_pending` 目前只执行了单画师 `artistId: 928`，**从未轮到 `582`**。
   - 同时 `runtime.ndjson` 记录到主线程高频 `event-loop-delay` 与 `watchdog-event-loop-stall`（单次阻塞达 **3,225 ms**），进一步拖慢启动扫描。

2. **缺少独立/前置剥离通道与异常隔离**
   - 像 `582` 这样 `artist_profile` 和 `local_file` 标签事实已完全在本地库里就绪的画师，剥离本身无需网络请求，却必须苦等全库扫描 + 全量发现排到自己才能执行；
   - `startup-discovery.js:389-392` 使用 `const failed = (await Promise.all(jobs)).find(Boolean); if (failed) throw failed.reason;`，任一画师在 `splitLocal` / `importCredit` 中抛出冲突异常都会直接中断整批发现任务。

### 3.4 建议的后续修复方向
1. **将纯本地可判定的冗余类 Danbooru 账号剥离从 `library_verify` 全库扫描强依赖中解耦**（可在启动早期或画师维度单独触发，不干等 20 分钟全库扫描）；
2. **给 `startup-discovery` 单画师任务加异常隔离**，单个画师冲突只记日志并跳过，不拖死后续画师；
3. **排查 `startup.library_verify` 耗时近 20 分钟与主线程 3 秒级卡顿原因**（后续单独做性能剖析）。
