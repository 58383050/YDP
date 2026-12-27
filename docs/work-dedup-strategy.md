# 跨站图片去重策略：目标要求与现状盘点

更新时间：2026-12-24（增量链路已由 `9565fcb` 落地并通过 L3；补充一次性存量回补要求）
核对来源：
- 代码：`src/server/platform/works/`（`admission.js`、`versions.js`、`record-fetcher.js`）、`src/server/similarity/`（`comparator.js`、`cluster.js`、`runner.js`、`new-site-gate.js`）、`src/server/waterfall/`（`order.js`、`publications.js`、`new-site-filter.js`）
- 调研报告与数据：`.data/r275.db` 只读快照（2026-12-24）、`artifacts/B03/perf-new-site-gate-20261223/report-group-new-site-gate-stall.md`

---

## 1. 核心目标

1. **构建类似「画师大集合」的「图片大集合」**：同一张图无论同时出现在多个 Booru 二手图站（Y / D / G / R34 等）、一手站与二手图站之间，还是**同一画师同时发在多个一手站点之间**（如 Pixiv + Twitter + Bluesky + B站 + ArtStation 等），都要能识别并收拢到同一个图片集合下完成去重（展示只出最优一份，下载不重复下，保留全部来源记录）。
2. **多图作品精确分镜页映射**：一手图源的单个链接里包含多张图片时（如 Pixiv 多页作品、Twitter 4 图、多一手站同步发同一组多图等），能够准确区分每一张图，构建 `y1-p1-d1`、`y2-p2-d2`（以及多一手站同页对应）这样的逐页关系，不把不同页混成同一张，也不把同一页拆成重复图。
3. **差分图不误吞**：同一画师的细微差分（表情/文字/局部改动）与跨站重压同图要区分对待，宁可保留簇内并排或待确认，也不能把不同差分图误合并覆盖。

---

## 2. 当前实现现状（三层能力与最新改动复核）

当前仓库**并非没有视觉查重**，而是已经存在三套分别负责「入库物理归同」「页级视觉分簇」「瀑布流展示折叠」的机制，只是三者尚未打通成完整的「图片大集合」去重体系：

### 2.1 层 A：入库物理归同层（`src/server/platform/works/admission.js` + `versions.js`）
这是目前**唯一会把不同站点物理收拢到同一个 `work_id` + `page_key`（真正合并成一张多源作品）**的层：
- **两级模型**：作品级 `work` + `work_source`；页级 `work_version.page_key`（`p0`、`p1`…）+ `page_basis`（`pages_response` / `pximg_p_url` / `md5_equal`）+ `content_key`（MD5）。
- **已有自动合并**：
  1. **原图 MD5 相同（`md5_equal`）**：跨来源 `content_key` 相等即并入同一 `work_id` 并继承页号。
  2. **Pixiv 回链与 `_pN` 页号（`pximg_p_url`）**：仅对 `Y`、`D`（`admission.js:103` 硬编码）解析 `originUrl` 中的 Pixiv 作品号与 `_p<N>` 页号。
  3. **主动反查补录（`supplement`）**：`record-fetcher.js` 在 `P`、`Y` 拉完目录后按 Pixiv 作品号反查 `D` 站 `pixiv:<pid>` 补录。

### 2.2 层 B：页级视觉相似度与分簇层（`src/server/similarity/`）
仓库**已具备成熟的视觉指纹查重与页级分簇底座**，且在生产库大规模运行：
- **视觉指纹比较器（`comparator.js` + Rust N-API `native/pair.node`）**：对封面图计算 32×32 灰度 + 63-bit pHash + 256-bit dHash + 16×16 RGB 色彩指纹，32 对批处理走 Rust 原生计算，经 `decideDirect` / `decideAligned` 级联严格阈值门判定 `match` / `no_match`。
- **同画师全站页级比对与分簇（`pairing.js` / `executor.js` / `runner.js` / `cluster.js`）**：按页身份 `{ workId, pageKey }` 在同画师名下跨所有站点（含二手站与一手站）两两比对，落表 `similarity_pair`，由并查集生成 `similarity_cluster` / `similarity_cluster_member`。
- **生产库规模（2026-12-23 报告实测）**：`similarity_pair` 已有 **24,217,416 行**（`completed` 23,868,420、`failed` 348,996）。
- **其他 Agent 最新重大改动（`fbe00dc`，2026-12-24）**：重构新站入流门控 `new-site-gate.js`，引入 Rust N-API 位图核（`native/gate.rs` / `gate.node`）、`057_new_site_gate_indexes.sql` 覆盖索引、`versions.js` 批量 `versionRowsByWorkIds`、`gates.js` 按待释放组精准核验，消除主线程事件循环长停顿。

### 2.3 层 C：瀑布流展示级折叠层（`src/server/waterfall/publications.js` + `order.js`）
- 瀑布流读面已有一层展示折叠（`representativesOf` + `projectPublications`），按 `P > Y > D > 一手站 > G > R34 > S`（且本地已下载优先）选出代表卡、隐藏其余重复卡。
- **但折叠条件非常严格**，仅在以下两种情况生效：
  1. 两张卡的 `content_key`（MD5）相同；
  2. 两张卡**已在同一 `similarity_cluster` 内**，且同时带有相同的**精确发布页链接**（目前仅认 `P:<pid>:p<N>` 和 `TWITTER:<pid>:<photoNo>`）。
- 除此之外的视觉相似簇成员，**不会被折叠去重**，只是在瀑布流里被排在一起并标 `clusterId`/`clusterSize`，仍各自作为独立卡片显示，也不影响下载域（`src/server/download/` 不消费 `similarity_cluster`）。

### 2.4 其他 Agent 近期关联改动（`6d451f6`、`3e58f5b`，2026-12-23~24）
- **画师集合准确性提升（跨站图片去重的前置基础）**：手动允许同站多账号绑定（自动关联仍排他进候选）、多账号社团自动拆分与误吸外链归位、封禁 `danboorubot` 假推特号、Pixiv 冲突过滤错配文件夹候选、7 天画师改名核查缓存。
- **抓取与调度提速**：`rescan-runner.js` 与 `task-drain.js` 共用按站拆组（`partitionSiteGroups`）且单站完成即释放槽位；`R34` 改为每端口独立 1000ms 口窗；`gallery-process.js` 改为 3 分钟无进度空闲超时并透传 `onProgress` 心跳；全站 429 自动换节点与 Clash listener/proxy-group 自动同步。

### 2.5 生产库实测快照（2026-12-24，`.data/r275.db` 只读）

**物理合并（`work_source` 共享同一 `work_id`）现状**：
- `D+P` 37,795、`D+G` 15,924、`D+P+Y` 15,885、`D+Y` 12,230、`P+Y` 5,854、`D+G+P` 5,242、`D+G+P+Y` 1,680、`D+G+P+R34+Y` 89。
- 非首页多页已配对（`page_key != 'p0'`）：**12,952 组**。
- 非 Pixiv 一手站（Twitter 94,757 / Bluesky 9,477 / Pawoo 3,740 / Lofter 3,311 / ArtStation 2,640 / Misskey 1,790 / Bilibili 914）与二手站、以及任意两个一手站之间的 `work_id` 合并数均为 **0**。

**各图站 `work_version` 页号归同依据分布**：

| 来源 | `pximg_p_url`（链接带 `_pN`） | `md5_equal`（有页号 / 无页号） | 无依据（`page_basis IS NULL`） |
| :--- | ---: | ---: | ---: |
| **P** | —（`pages_response` 53,980） | — | 0 |
| **D** | 85,295 | 372 / 11,623 | 75,082 |
| **Y** | 12,509 | 11,135 / 960 | 48,863 |
| **G** | **0** | 9,634 / 9,851 | 12,820 |
| **R34** | **0** | 964 / 1,529 | 959 |

---

## 3. 对照目标要求：当前真正剩余的缺口

结合最新代码复核，真正阻碍达成目标的缺口有 5 项：

1. **`G`、`R34`（及其他非 Y/D 图站）未接入 Pixiv 回链与 `_pN` 解析**
   - `admission.js:103` 写死 `const booru = record.source === 'Y' || record.source === 'D';`（`versions.js:61` 的 `resolveVersionRows` 同样只认 `Y`/`D`）。
   - 导致 `G`、`R34` 的 `pximg_p_url` 全为 **0**，无法直接与 `P` 站逐页归同，只能靠 MD5 经 `D`/`Y` 间接挂靠。
2. **非 Pixiv 一手站 ↔ 二手图站、以及一手站 ↔ 一手站未进入物理 `work` 集合**
   - `admission.js` 只认 Pixiv 回链与 `content_key`（MD5），不解析 Twitter / Bluesky / B站 等一手回链；且一手站目录接口不提供 MD5，跨平台上传还会重压/转格式，导致一手↔二手（非 P）与一手↔一手在 `work_source` 层合并数为 **0**。
3. **「视觉相似簇（`similarity_cluster`）」与「图片大集合去重」尚未打通（核心架构缺口）**
   - `similarity/` 虽然已经把跨站同图（含一手↔一手、一手↔二手、无 `_pN` 多页图）按页级比对出 `match` 并聚成了簇，但它**只影响瀑布流相邻排序与新站门控，不产生真正的去重集合**：
     - `publications.js` 仅对「同簇 + 精确 `P:pid:pN` / `TWITTER:pid:photoN`」折叠；只要缺精确页号链接（如 `P + TWITTER`、`TWITTER + BLUESKY`、`P + BILIBILI`、或只标 `artworks/<pid>` 的多页图），卡片依然重复并排出现；
     - 下载域与作品模型完全不感知 `similarity_cluster`，同一张图在不同站点仍会各自独立存在、可能被重复下载。
4. **一手站落盘真实 MD5 未回填到 `work_version.content_key`**
   - 一手站原图下载落盘后可算出真实 MD5，但当前未回填到 `work_version.content_key` 触发同 `work` 待定页（`page_key IS NULL`）与同画师无损跨源对碰。
5. **调度层遗留副作用（Y 站等 D 站）**
   - 最新提交 `3e58f5b` 已完成 `rescan-runner` 按站拆组释放与 `R34` 每口独立时钟，但 `record-fetcher.js:179` 仍在 `Y` 站拉完目录后同步等待 `supplement(records)`（排队占 `D` 站端口逐条查 `pixiv:<pid>`），导致 `Y` 站端口拉完目录即空闲却迟迟不释放 `Y` 站并发槽位。

---

## 4. 下一步去重落地策略（复用现有底座，不重复造轮子）

原则：**不再另起一套视觉指纹引擎**，而是把现有的「入库归同（`admission`）」「真实 MD5 回填」「已有视觉相似引擎（`similarity/` + Rust N-API）」「展示/下载选源（`publications` + `download`）」四块打通成统一的「图片大集合」去重链路：

### 第 1 步：补齐目录元数据层（零下载成本，低风险先做）
- **全图站统一 Pixiv 回链与 `_pN`**：放开 `admission.js:103` 与 `versions.js:61` 仅限 `Y`/`D` 的硬编码，让 `G`、`R34` 及所有图站统一走 Pixiv 作品号与 `_pN` 解析，先彻底打通 `Y / D / G / R34 → P` 逐页映射。
- **非 Pixiv 一手站 ↔ 二手图站回链解析**：扩展 `admission.js` 解析图站 `originUrl` 中的 Twitter / Bluesky / B站 等一手链接（单图直接同页合并；多图先归同 `work`、`page_key` 置待定，交由第 2/3 步对页）。
- **配文显式互指（可选）**：一手站动态/推文配文若明确含同画师 Pixiv 等作品链接，作为作品级归同线索。

### 第 2 步：落盘真实 MD5 回填层（零误判解开待定页与无损跨一手站）
- 一手站原图下载落盘算出真实 MD5 后，回填对应 `work_version.content_key`。
- 回填同时触发两类精确对碰：
  1. 同 `work` 内 `page_key IS NULL` 待定页对碰，命中即补齐 `page_key`（`md5_equal`）；
  2. 同画师下其他未重压来源（含二手站与其他一手站）的跨源 MD5 对碰，命中即并入同一图片集合。

### 第 3 步：打通已有 `similarity/` 引擎到「图片大集合」去重（一手↔一手与重压图主力）
- **两级配合，而非替代现有相似度检索**：
  - **第一级（保留现有 `similarity/` + Rust `pair.node`）**：继续负责全量快速粗筛与差分聚集（已有 2400 万+ 页级比对事实，不推倒重算）。
  - **第二级（叠加「强同图复核」）**：只对第一级筛出的候选对、以及同一多图作品内的 `page_key IS NULL` 待定页运行，专门区分「单纯跨站重压/缩放/转格式」与「画面内容实质改动的差分」，用于拍板是否自动合并去重。
- **强同图适用场景**：
  1. **一手 ↔ 一手**跨平台同步发图（如 `P ↔ TWITTER / BLUESKY / BILIBILI / LOFTER` 重压转码导致 MD5 不同）；
  2. **一手 ↔ 二手**搬运后重压或缺回链；
  3. **二手 ↔ 二手**（`Y / D / G / R34` 间）不同压缩版本且缺回链；
  4. **多图作品精准对页**（二手站仅标作品总链接且重压导致 MD5 不一致时，与一手站多页逐页复核锁定 `y1-p1-d1`、`y2-p2-d2`）。
- **核心边界：同平台内部禁止非 MD5 强同图自动合并**：
  - **仅限跨不同平台生效**：非 MD5 的强同图自动合并只在不同站点之间触发；自动并入同一「图片大集合」（页级逻辑集合），瀑布流按站点优先级 + 画质只展示最优主图，下载层感知集合避免重复下载，卡片上仍可查看/切换全部来源。
  - **同平台内部不自动合并**：同一站点内的不同作品或不同页（无论一手站还是二手站），除非文件 **MD5 完全一致**，否则绝不通过强同图自动隐藏或跳过下载，只保留在 `similarity_cluster` 中并排展示（支持人工一键「合并为同图」或「标记为不同差分」），防止误吞画师的细微表情/文字/修图差分。
- **性能边界**：严格限定在同画师（或同 `work` 待定页）内增量触发，延续 `fbe00dc` 的覆盖索引与 Rust 位图核规范，不引入主线程同步大扫描。

### 配套调度优化（不改去重语义）
- 保留 `Y → D` 的 `supplement` 补查去重逻辑，将释放 `Y` 站并发槽位的时机提前到 `Y` 站目录拉取完成之后，解除 `Y` 站空等 `D` 站补查的阻塞。

---

## 5. 强同图判定的开源参考与后续 Agent 调研指引

本节列出 GitHub 上与「强同图复核 / 相似图去重 / 二次元图库集合建模」相关的开源项目作为候选起点，供后续设计和实现参考。

### 5.1 候选开源项目（按用途分类）

1. **强同图感知复核（区分跨站重压/缩放 vs 局部表情/文字差分，适配现有 Rust N-API）**
   - **`kornelski/dssim`**（https://github.com/kornelski/dssim ，Rust）：纯 Rust 多尺度 SSIM 实现（`dssim-core`），模拟人眼感知图像差异，适合在粗筛之后对候选对做高分辨率复核。
   - **`rust-av/ssimulacra2`**（https://github.com/rust-av/ssimulacra2 ，Rust）：SSIMULACRA2 质量指标的纯 Rust 移植，专门区分有损压缩失真与画面内容实质改动，适合作为局部差分拦截器候选。
   - **`DenebTM/dupimg`**（https://github.com/DenebTM/dupimg ，Rust）：将感知哈希粗筛、`dssim-core` 精比、持久化缓存与集合间对比串成完整流程，适合参考两阶段流水线组织方式。

2. **二次元 / Booru 业务集合模型**
   - **`hydrusnetwork/hydrus`**（https://github.com/hydrusnetwork/hydrus ，Python）：明确区分 **Duplicate（强同图：不同分辨率/格式/质量，合并并选主图 King）** 与 **Alternate（差分：换装/换表情/换色，仅关联不合并）**，其状态机、组内传递性与主图选举思路与本项目「图片大集合」高度贴合。

3. **跨站搬运指纹与工程底座**
   - **`meta/ThreatExchange`（PDQ）**（https://github.com/meta/ThreatExchange ）：256-bit DCT 感知哈希，针对跨站格式转换、降质重压与旋转/翻转设计，可作为 64-bit pHash 碰撞率过高时的升级备选。
   - **`qarmin/czkawka`**（https://github.com/qarmin/czkawka ，Rust）：成熟的 Rust 多线程相似图引擎（`czkawka_core`），可参考其并发批处理与本地指纹缓存结构。

### 5.2 给后续 Agent 的独立思考与调研要求

- **不要盲抄，先独立判断**：以上项目仅作为起步参考，**不是钦定方案**。任何后续接手的 Agent 在引入外部算法或 crate 前，都应结合本项目现有底座（`src/server/similarity/native/pair.node` 与 `gate.node`，以及 `AGENTS.md` 模块化与严禁补丁套补丁要求）独立思考：**到底值不值得借鉴、直接复用现成 crate 还是只吸收其思路自写更轻量的核**。
- **鼓励继续扩搜更多项目与方法**：如果发现上述方案在二次元线条图、文字气泡、细微表情差分、性能开销或依赖体积上不够理想，**鼓励主动去 GitHub、论文或其他开源图库项目继续搜索更多可借鉴的实现与方法**（如局部块级最大误差、边缘/梯度差分、关键点对齐、其他 Booru/图库去重实践等），不要局限于本节清单。
- **以本地实测数据为准**：无论最终采用哪套方案，落代码前都必须先用本地真实样本（跨站重压同图 vs 表情/文字/局部差分）做离线对照评测，记录误合并率、漏检率与耗时，确认收益明确后再集成。

---

## 6. 存量历史数据一次性回补要求（仅执行一次，不常驻）

提交 `9565fcb` 已将第 4 节的增量去重链路全部落地（`058_work_dedup.sql`、`strong.rs`/`strong.node`、`dedup-reconciler.js`、`dedup-sets.js`、`content-key-backfill.js`、`G`/`R34` 与非 Pixiv 一手回链、`Y` 站提前释槽），**后续新抓取、新下载、新相似轮均会自动走新逻辑**。

但重启前已入库、已下载、或相似轮已 `completed` 的历史旧数据尚未经过新逻辑处理。**这类历史欠账只会出现这一次**，因此回补必须遵循「一次性处理、跑完即止、绝不给主链路留长期包袱」原则：

### 6.1 设计红线（防止为一次性需求污染常驻代码）
- **不做长期常驻后台扫描/轮询**：通过一次性完成标记（如持久化状态键）控制，全部旧数据补完后直接标记完成，后续每次启动 O(1) 跳过，不再扫全库；待生产库回补确认完成后甚至可直接清理一次性入口。
- **零重复造轮子**：所有判定与写入一律复用现有 `dedup-reconciler.js`、`content-key-backfill.js`、`dedup-store.js`、`pixiv-backlink.js`，禁止另写第二套判定逻辑。
- **不阻塞生产、不外部直写生产库**：必须在服务进程内（或经正式离线维护流程停服后）执行，严禁服务运行时外部直写 `.data/r275.db`；服务内执行时须分批低优先级让出事件循环，不影响瀑布流交互与正常抓取。
- **可幂等、可断点续跑**：中途重启能从剩余未处理画师/记录继续，不重复写脏数据，不覆写 `manual_merged` / `manual_separated`。

### 6.2 需要一次性回补的三类旧数据
1. **历史 `similarity_pair` 跨平台已匹配对 → 强同图复核（收益最大）**
   - 扫描历史上已 `completed` 但尚未落账 `work_dedup_pair` 的跨平台 `match`（直接复用 `dedupStore.listPendingMatchPairs(artistId)` 与 `reconciler.reconcileArtist(artistId)`）。
   - 当前勾选画师可优先跑，其余画师低优先级逐个跑完，严格沿用「同平台绝不自动合并」红线。
2. **历史已在盘的一手站原图 → 真实 MD5 回填（零网络开销）**
   - 扫描 `library_file.present = 1 AND library_file.content_key IS NOT NULL` 且对应 `work_version.content_key IS NULL`（排除有损替代版）的旧记录，逐条调用现有 `contentKeyBackfill.backfill(...)`，一次性补齐 `work_version.content_key`、解开历史待定页并建立跨源 `md5_equal`。
3. **历史已入库的 `G`/`R34` `_pN` 与非 Pixiv 一手回链 → 逻辑集合归同（不硬改旧 `work_id`）**
   - **禁止物理改写历史旧 `work_id`**（牵扯 `work_version`、`crawl_work`、`download_task`、`similarity_pair` 多表外键，风险过高）。
   - 改为扫描历史 `work_source.origin_url`，把能精确解析出 `P:<pid>:p<N>` 或非 Pixiv 一手精确页（如 Twitter `status/<id>/photo/<N>` 及单图帖）的老记录直接写入 `work_dedup_pair`（页级逻辑大集合），零外键风险，瀑布流折叠与下载防重即刻生效。
