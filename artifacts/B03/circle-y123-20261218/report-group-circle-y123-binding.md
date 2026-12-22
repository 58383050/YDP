# B03 通用社团/画师身份整改真实库现状调研（group/group）

- 日期：2026-12-18
- 任务性质：只读调研；唯一写入为本报告，不改源码、不写运行库、不启动或停止服务、不提交、不派单。
- 调查对象：`.data/r275.db` 中画师 `582`（当前名 `niliu_chahui`）及其 Y 站四个账号 `Y1–Y4`，以及当前工作树身份整改代码和运行时间线。
- 运行环境：Node `v24.21.0`；数据库均以 `node:sqlite` 的 `new DatabaseSync('.data/r275.db', { readOnly:true })` 打开并立即执行 `PRAGMA query_only=ON`；只读取聚合与本画师相关行，未复制库，未输出凭据/Cookie。
- 源码基线：`HEAD=7562eb7`（`2026-12-17 23:34:15 +0800`）；身份、下载、platform/priority、waterfall/repository 等改动仍为未提交工作树改动。本文行号均按当前磁盘文件读取。

## 0. 结论摘要

1. **Y1–Y3 仍绑在 `582` 的直接原因已确定：当前整改代码的拆分锚点判定存在逻辑缺陷。** `src/server/identity/credit-import.js:94-103` 要求同一站点存在且仅存在 1 个“目录名锚点账号”；本库目录名是 `niliu_chahui`，它同时是已确认社团（`society.id=13`），唯一同名账号是 Y4（账号 `2087`）。代码在 `:99` 用 `!creditsOf.isCircle(tag)` 排除了它，又在 `:99` 用 `!disputed.has('Y:niliu_chahui')` 排除了它，导致 Y1、Y2、Y3 的 `anchors.length=0`，在 `:102` 直接 `continue`，永远走不到 `:111` 的 `commit`。
2. **Y4 不会被迁走；Y1–Y3 会在内存中被分组，但不会产生“迁出”结果。** Y4 账号 `2087` 是人工绑定（`binding_origin=manual`），候选 `454` 已确认；拆分路径不处理它。Y1–Y3 在空跑中分别形成 `Y:loran`（16 件）、`Y:laoan`（14 件）、`Y:yue_(qtxyjiang)`（2 件）三组，但均在 `credit-import.js:102` 因 `anchors=0` 跳过。当前代码没有显式“保留/迁出”标志，Y4 的“保留”是路径自然不触及，Y1–Y3 也尚未真正判为迁出。
3. **判定主因是“更改无效（逻辑缺陷）”，而不是仅“未部署”。** 现有证据显示 19:31:53 启动的进程晚于身份源码修改时间，且 `启动R275.bat:62` 直接启动 `src\server\main.js`，大概率已加载整改源码；但缺少启动 stdout/模块加载日志，不能硬证明。即使假定已加载，上述 `anchors=0` 仍会使拆分失效。数据库中无整改产物（无 `binding_reassigned`、`work_attribution` 为 0、账号/文件/目录未变），但不能据此断言库“完全未被处理”。
4. **自动拆分触发器只有启动后的全量身份发现。** 当前代码中快启动的 `backgroundPaused` 只传给相似度/抓取，不拦身份发现；`startStartupJobs` 仍会等待 quick_check、启动扫描并进入全量轮次调用 `splitLocal`。未发现快启动代码把该触发点跳过的证据；但缺少 19:31–20:55 的生产启动日志，不能证明 582 在全量轮次中被访问到。
5. **相关未完成项**：数字目录/`old` 迁图与“只留一张图”未实现；按标签真实顺序跳过社团、由个人作者落目录已写入当前工作树并有合成测试，但真实库 Y1–Y3 尚未拆分，下载仍会解析到 `582`。详见 §6。

## 1. Q1：真实库中 niliu_chahui 与 Y1–Y4 的现状

### 1.1 社团、画师与账号

只读查询结果：

- `society`：`{id:13, name:'niliu_chahui', status:'confirmed'}`；`society` 共 82 行；`society_relation`、`society_account` 均为 0 行。
- `artist` 582：`status='confirmed'`，`source_names='{"y":582,"p":1580,"d":582,"bilibili":3407,"twitter":3410,"bluesky":3412}'`。
- `artist_folder` 582：只有 `rel_path='niliu_chahui'`；全库不存在 `loran`、`laoan`、`yue_(qtxyjiang)` 目录行。

`account WHERE artist_id=582` 的相关行（按站点、账号 ID）：

| 展示归属 | 平台 | 账号 id | 账号 UID | 显示名 | 绑定来源 | 状态 | first_full_done | 绑定证据摘要 |
|---|---|---|---:|---|---|---|---:|---|
| Y1 | Y | 964 | 43532 | `loran` | auto | active | 0 | `catalog_tag:loran` + 16 条 `local_work_author` |
| Y2 | Y | 965 | 33499 | `laoan` | auto | active | 0 | `catalog_tag:laoan` + 14 条 `local_work_author` |
| Y3 | Y | 966 | 33878 | `yue_(qtxyjiang)` | auto | active | 0 | `catalog_tag:yue_(qtxyjiang)` + 2 条 `local_work_author` |
| Y4 | Y | 2087 | 27459 | `niliu_chahui` | manual | active | 0 | `catalog_tag:niliu_chahui`、`folder_name:niliu_chahui` |
| Y4（D 侧） | D | 2088 | 142920 | `niliu_chahui` | manual | active | 0 | `catalog_tag:niliu_chahui`、`folder_name:niliu_chahui`、`local_work_candidate` |
| 社团一手站 | P | 1574 | 50258193 | `逆流茶会` | auto | active | 0 | 多条 `local_work_author`、`local_work_candidate` |
| 跨站 | TWITTER | 4663 / 4664 / 4665 | `hive_yuegong` / `niliuchahui` / `nlch67` | 同名 UID | auto | active | 0 | `cross_link` |
| 跨站 | BILIBILI | 4661 / 4662 | `12044822` / `7012075` | 同名 UID | auto | active | 0 | `cross_link` |
| 跨站 | BLUESKY | 4666 / 4667 | `did:plc:ewbgkzbakka46vqfpzwq6rw6` / `nlch.bsky.social` | 同名 UID | auto | active | 0 | `cross_link` |

`artist_name WHERE artist_id=582` 共 12 行：`582: niliu_chahui(current/manual)`、`1468: loran(alias/Y)`、`1469: laoan(alias/Y)`、`1470: yue_(qtxyjiang)(alias/Y)`、`1580: 逆流茶会(alias/P)`，其余为 BILIBILI/TWITTER/BLUESKY 账号别名；无证伪标记。

另外存在画师 `920`：当前名 `laoan`（D 侧）、目录 `三千`、账号 `2717 D/175468 laoan`、`1582 P/57759368 三千`、`2991 WEIBO`，本地文件 0。它不是 Y 站 `laoan`（账号 965），目录也不是 `laoan`。

### 1.2 候选与身份事件

- `binding_candidate WHERE artist_id=582 AND status='pending'` 仅 3 行，全部是 P 站：
  - `512`：`P/7638711`，`山桂贰`
  - `513`：`P/18851282`，`Loran`
  - `581`：`P/75026394`，`朱鷺咲浅羽`
- 按平台+UID 检查：
  - `Y/43532`（`loran`）：`account` 1 行（id 964，582），`binding_candidate` **0 行**。
  - `Y/33499`（`laoan`）：`account` 1 行（id 965，582），`binding_candidate` **0 行**。
  - `Y/33878`（`yue_(qtxyjiang)`）：`account` 1 行（id 966，582），`binding_candidate` **0 行**。
  - `Y/27459`（`niliu_chahui`）：`account` 1 行（id 2087，582，manual），`binding_candidate` 1 行：`454`，`confirmed`。
  - `D/142920` 对应候选 `455`，`confirmed`。
- 画师 582 的 Y 账号事件：`964/965/966` 只有 12-13 的 `binding_auto`（事件 `2331/2332/2333`，`2026-12-13T16:51:57Z`）；`2087/2088` 是 12-14 的 `binding_confirmed`（`3728/3771`）与 `candidate_confirmed`（`3729/3772`）。**12-14 后无 582 的身份事件**。
- `identity_event` 全表计数：`binding_auto=5491`、`site_circle=1691`、`binding_confirmed=19`、`candidate_denied=15`、`candidate_confirmed=12`、`auto_skipped_bound=4`、`binding_removed=2`、`artist_registered=2`、`alias_falsified=2`、`artist_removed=1`、`alias_restored=1`。`binding_reassigned=0`。
- `work_attribution` 全表 **0 行**。

### 1.3 本地文件与目录归属

`local_file WHERE artist_id=582`：**247 行，全部 `present=1`**，主目录全部是 `niliu_chahui/...`，没有脱离该主目录的行。子目录分布：

| 子目录 | 文件数 |
|---|---:|
| `niliu_chahui/old/` | 189 |
| `niliu_chahui/`（根） | 40 |
| `niliu_chahui/huge/` | 16 |
| `niliu_chahui/3/` | 2 |

`library_config` 路径：`library_root='D:\1an'`、`package_root='D:\24.4.2\mpkg'`。文件系统只读存在性检查：

```text
D:/1an/niliu_chahui true
D:/1an/loran false
D:/1an/laoan false
D:/1an/yue_(qtxyjiang) false
D:/24.4.2/mpkg/niliu_chahui true
D:/24.4.2/mpkg/loran false
D:/24.4.2/mpkg/laoan false
D:/24.4.2/mpkg/yue_(qtxyjiang) false
```

因此 Y1–Y3 各自对应的个人目录、`.mpkg` 目录均不存在；本地图片仍全在 582 的 `niliu_chahui` 目录树内。

### 1.4 work_source / work_meta 标签证据

把 247 个本地文件名按 `parseFileWork` 解析成 `source/source_pid`，再只读 LEFT JOIN `work_source` 与 `work_meta` 统计：

```text
total=247  facts=49  noFacts=198
coverage: { 'Y:noFacts':194, 'P:noFacts':4, 'P:facts':1, 'Y:facts':48 }
facts 中 niliu_chahui 为 circle 的作品: 49/49
facts 中同时出现个人 artist 标签的作品: 32
```

Y1–Y3 逐人统计（均由 `work_source.source='Y'`、`work_meta.meta_source='Y'` 的标签事实得出）：

| 展示名 | 作品数（local_file） | 全部 present | 全部含 `niliu_chahui:circle` | 全部含个人 `artist` | Y PID |
|---|---:|---|---|---|---|
| Y1 `loran` | 16 | 是 | 是 | 是（`loran`） | 1097596, 1177333, 1242579, 1243956, 1244085, 1245566, 1245567, 1249910, 1252557, 1255788, 1258434, 1260843, 1262010, 1262011, 1217987, 1217988 |
| Y2 `laoan` | 14 | 是 | 是 | 是（`laoan`） | 1003223, 1005271, 1007233, 1008743, 1009160, 1019788, 1019790, 1022329, 1036066, 1036067, 1040941, 1051519, 1054791, 996038 |
| Y3 `yue_(qtxyjiang)` | 2 | 是 | 是 | 是（`yue_(qtxyjiang)`） | 629633, 630235 |

原样示例（`work_meta.tags_json` 的 tags/types）：

- `Y 1217987`：`tags` 含 `loran`、`niliu_chahui`；`types` 为 `"loran":"artist","niliu_chahui":"circle"`。
- `Y 1003223`：`tags` 含 `laoan`、`niliu_chahui`；`types` 为 `"laoan":"artist","niliu_chahui":"circle"`。
- `Y 629633`：`tags` 含 `yue_(qtxyjiang)`、`niliu_chahui`；`types` 为 `"yue_(qtxyjiang)":"artist","niliu_chahui":"circle"`。
- `Y 1097596` 的本地文件名同时含 `loran`、`niliu_chahui`，位于 `niliu_chahui/old/`，`present=1`。

结论：Y1–Y3 不仅有本地图，而且 `work_meta` 中明确同时带各自个人 `artist` 标签与社团 `niliu_chahui` 的 `circle` 标签；Y4 的 Y 账号显示名为 `niliu_chahui` 且为人工绑定，另有已确认候选 `454`。

## 2. Q2：整改后端是否加载过，数据库是否有整改产物

### 2.1 时间线对照

| 时间（2026-12-18，+0800） | 事项 | 证据 |
|---|---|---|
| 12-17 23:34:15 | `HEAD` 提交 `7562eb7` | `git log -1` |
| 10:40:29–11:01:01 | 身份源码修改落盘：`binding.js`、`repository.js`、`startup-arbitration.js`、`split-candidate.js`、`coop-credits.js`、`credit-import.js` | `Get-Item ... LastWriteTime` |
| 18:12:49–18:25:46 | 快启动相关源码修改：`db-bootstrap.js`、`crawl/startup.js`、`main.js` | 同上 |
| 18:30:45 | `dist/web/index.html` 构建时间 | 同上 |
| 19:31:53 | 真实桌面链路启动；launcher node PID `84200`，server node PID `111292`，5.76 秒监听 | `artifacts/B05/live-7562eb7-20261217-234019/report-group-real-db-measure.md:27-34` |
| 20:25:55 | 旧 monitor JSONL 最后一行，`elapsedMs=3242659` | `real-db-measure-...-monitor.jsonl` 第 2086 行 |
| 20:37 | 用户截图显示 Y1–Y3 仍在 `niliu_chahui` 下 | 用户反馈与截图 |
| 20:40:26 | `identity_event` 最新 id `7240`：`auto_skipped_bound`, `account:2 -> artist:52` | 只读 SQL |
| 20:55:15 | `.data/r275.db` 最后修改；`-wal` 20:55:16 | `Get-Item` |
| 21:53 左右 | 当前无 R275 `node` 进程，无 `3001` 监听 | `Get-CimInstance` / `Get-NetTCPConnection` |

`启动R275.bat:62` 直接 `spawn(process.execPath, ['src\\server\\main.js', '--desktop'])`，**不是加载 `dist/web` 后端**。因此从时间顺序看，19:31:53 启动的 Node 进程在读取 `src/server/main.js` 及其依赖时，磁盘上的身份源码早已是 10:40–11:01 的工作树版本；新进程没有旧模块缓存。**按间接证据，整改后端“大概率已加载”；但缺少 PID 111292 的启动 stdout、模块路径日志或进程命令行快照，无法作 100% 直接证明。**

另需注意：最新事件 `7240` 的 `auto_skipped_bound` 已在 `HEAD` 的 `src/server/identity/binding.js:147`（`git show HEAD:...` 可复现）存在，因此它只能证明 19:31 后的进程运行过身份绑定逻辑，**不能单独证明加载的是整改后的新代码**。

### 2.2 数据库是否有整改产物

只读检查结果：

- `identity_event` 无 `binding_reassigned`（0 行），最后一条 582 相关事件为 12-14；12-18 只有 `7236–7239`（07:36Z 的 4 条 `binding_auto`）与 `7240`，均不涉及 582。
- `account` 中 Y1–Y3 仍是 `artist_id=582`、`binding_origin=auto`、`first_full_done=0`。
- `artist_folder` 没有 `loran`/`laoan`/`yue_(qtxyjiang)`；`D:/1an` 与 `D:/24.4.2/mpkg` 也不存在这三个目录。
- `local_file` 247 行仍全部在 582 的 `niliu_chahui/...`；`work_attribution` 0 行。
- 582 的 `artist_fetch_scope` 仍存在，账号 964/965/966/2087 的抓取 scope 仍指向 582；582 的抓取任务有 `done/queued/running` 各状态行（最新 `queued` id 1748、`running` id 1211），没有新拆分画师的抓取任务。

**结论**：可以确认“没有整改结果落库”（无拆分账号、目录、文件、归属、`binding_reassigned`）。但**不能据此断定库完全未被整改逻辑处理过**：按 §4 的代码分支，即使 `splitLocal(582)` 被调用，也会因 `anchors=0` 直接跳过，数据库外观同样零变化。要区分“未执行”和“执行后空跑”，缺生产逐画师发现日志或专门 trace。

## 3. Q3：整改逻辑的触发时机与快启动后的执行情况

### 3.1 当前代码的触发点

| 触发场景 | 代码位置 | 是否调用 `splitLocal` | 说明 |
|---|---|---|---|
| 启动后全量身份发现 | `src/server/main.js:464-465` → `src/server/wiring/startup-jobs.js:36-45` → `src/server/wiring/startup-identity.js:56-60,238-245` → `src/server/identity/startup-discovery.js:302-311` | **是**（`:308`） | 只有 `!directOnly` 的完整轮次调用；这是当前唯一自动调用点。 |
| 启动早期直读轮次 | `startup-discovery.js:287-296` | 否（该轮 `directOnly` 为真） | 但同一批画师随后进入 `full = runRound(artists, 0, artists)`，完整轮次仍会对 582 调用。 |
| 导入完成后 `discoverArtist` | `main.js:260-263`、`main.js:253-258`；`credit-import.js:23-27` | 否 | 导入触发的 `discoverPendingArtists` 未注入 `splitLocal`；`onImported` 仅做存在性核查。 |
| 手动重扫 `/api/library/rescan` | `src/server/library/routes.js:56`、`:102-107` | 否 | 仅 `enqueueScan()`，不触发身份 discovery / split。 |
| 候选确认/否认 | `src/server/identity/routes.js:38-49` | 否 | 确认只走 `confirmCandidate`；否认并新建独立画师只在已有 `binding_candidate` 行时调 `splitCandidate`。Y1–Y3 **没有候选行**，不能由此触发。 |
| 手动绑定 `/api/accounts` | `src/server/identity/routes.js:54-62` | 否 | 只走 `writeBinding`，不扫描本地文件。 |
| 下载准入 `creditOwner` | `src/server/download/card-resolver.js:138-143`、`src/server/identity/credit-import.js:31-38` | 否 | 只解析已绑定/待识别作者；Y1–Y3 当前直接返回 `582`。 |

### 3.2 快启动整改是否跳过该触发点

- `main.js:242-243` 的 `awaitingCheck` / `backgroundPaused` 只传给 `similarityDomain`（`main.js:293-294`）和 `crawlWiring`（`main.js:358-365` 的 `isImportPending: backgroundPaused`），**没有传给 `discoverPendingArtists` / `startStartupJobs` 的身份链**。
- `db-bootstrap.js:95-99` 在桌面快启动路径返回 `{mode:'normal', db:probe, verified}`，其中 `verified` 是 quick_check 的 Promise；`main.js:440-445` 在监听之后等待它，`false` 时回退恢复页，通过后 `main.js:454` 置 `awaitingCheck=false`，`main.js:464` 仍调用 `startStartupJobs`。因此 quick_check 通过时，`splitLocal` 触发链仍会启动。
- `wiring/startup-jobs.js:46-69` 在 `migration.startupReady` 后调用 `library.verifyAtStartup`；有 pending 队列时 `onIndexed` 在扫描回调中调用 `discover({direct, ready: libraryReady})`（`:58-61`），无队列时在扫描完成后的 `:68` 调 `discover()`。两条路径都进入 `startup-discovery.js` 的完整轮次。
- `crawl/startup.js:21-43` 只是把启动轮登记按每批 16 个让出事件循环，针对的是抓取集合 `listFetchScope()`，**不跳过身份发现**；新拆分出的画师仍由 `main.js:126` 的 `onFetchScopeAdded` 回调 `crawlStartup.enroll` 登记。
- 全量发现会对 `artistId === undefined` 取 `identityRepo.listArtists()`（`startup-discovery.js:254,262`）；582 有 247 个本地文件、4 个 Y 账号，不会被 `prepareFull` 的 `:269-272` 空目录/无账号条件跳过，因此 582 在完整轮次候选集合内。

**结论（代码层）**：未发现快启动代码把 `splitLocal` 触发点删除或条件性跳过；`directOnly` 只是早轮跳过，全量轮次仍调用。**证据缺口**：没有 19:31–20:55 的启动 stdout（如 `startup identity discovery started pending=...`、逐画师日志）和 582 实际访问时间，无法证明当时全量轮次已经遍历到 582。另 582 的 198 个 noFacts 本地文件中 194 个是 Y 站；真正调用 `splitLocal` 时 `credit-import.js:55-61` 会对这些文件走网络 `read`（网络失败则 `:60` continue），可能显著拖慢 `splitLocal(582)` 完成。该耗时未在生产样本中测量。

## 4. Q4：现代码对 Y1–Y3 的判定与只读空跑

### 4.1 只读空跑方法与实际输出

用只读连接 + 当前 `creditIndex` / `createMetadata`，复制 `credit-import.js:40-115` 的读取与分组逻辑到内存，**不调用 `commit`、不调用 `assignOwner`、不写库、不联网**（遇到 198 个无标签事实文件按 `noFacts` 统计，不模拟网络读取）。实际输出：

```text
folder = "niliu_chahui"
pending candidates: [ 'P:山桂贰', 'P:Loran', 'P:朱鷺咲浅羽' ]
present files: 247
parsed= 247 withFacts= 49 noFacts= 198
disputed = [ 'Y:niliu_chahui' ]
homeTags = []

=== groups (pre-anchor) ===
Y zhongwu_chahui matches=1 shared=true person=896/auto/active
Y laoan matches=14 shared=true person=582/auto/active
Y loran matches=16 shared=true person=582/auto/active
Y sarena matches=7 shared=true person=919/manual/active
Y meion matches=3 shared=true person=495/auto/active
Y yue_(qtxyjiang) matches=2 shared=true person=582/auto/active
Y aimee_(emi) matches=6 shared=true person=29/auto/active

=== per-group branch trace (credit-import.js:91-113) ===
Y zhongwu_chahui => PROCEED (person=other-artist)
  anchors for Y:laoan => []
Y laoan => SKIP@L102 (anchors=0)
  anchors for Y:loran => []
Y loran => SKIP@L102 (anchors=0)
Y sarena => PROCEED (person=other-artist)
Y meion => PROCEED (person=other-artist)
  anchors for Y:yue_(qtxyjiang) => []
Y yue_(qtxyjiang) => SKIP@L102 (anchors=0)
Y aimee_(emi) => PROCEED (person=other-artist)
```

### 4.2 每一步分支结论（带 file:line）

1. **进入 `splitLocal(582)`**：`credit-import.js:41` 取 `folder = niliu_chahui`。`:47-48` 只遍历 `present` 文件；本库 247 个全部 present。
2. **建立圈子和 `disputed`**：49 个有事实的本地作品均含 `niliu_chahui:circle`（§1.4）。`coop-credits.js:20-38` 把 `niliu_chahui` 放入 `groups`，不放入 `people`；`credit-import.js:63-64` 对每个 circle 标签执行 `disputed.add('Y:niliu_chahui')`。故 `disputed` 实际为 `[ 'Y:niliu_chahui' ]`。
3. **Y1–Y3 形成个人组**：按 `work_meta` 标签，`loran` / `laoan` / `yue_(qtxyjiang)` 是 `artist` 且非 confirmed society，进入 `people`；`first` 为各自个人名，`shared` 因存在 circle 或多人而为 `true`。`credit-import.js:74-76` 因个人名对应的 `toFolderName(...).localName` 不等于 `niliu_chahui`，不进入 `homeTags`；`:78-83` 形成三组和 `matches`：
   - `Y:loran`：16 件，`person` 指向账号 964（`artist_id=582`、`binding_origin=auto`、`status=active`，有 `catalog_tag=loran`）。
   - `Y:laoan`：14 件，`person` 指向账号 965（同上，`catalog_tag=laoan`）。
   - `Y:yue_(qtxyjiang)`：2 件，`person` 指向账号 966（同上，`catalog_tag=yue_(qtxyjiang)`）。
4. **`credit-import.js:94-103` 锚点计算失败**：
   - `:92` 取 `sameSite` = 582 下所有 active Y 账号：964、965、966、2087。
   - `:95` 三个 `person` 均满足 `origin=auto/status=active/catalogTag`，通过。
   - `:96-101` 对每个候选要求：不是 `person` 自身、active、`toFolderName(tag).localName === folder`、`!creditsOf.isCircle(tag)`、`!disputed.has('Y:'+tag)`，且存在 `catalogTag` / manual / homeTag。
   - 对 964：965、966 的 tag 不是 `niliu_chahui`，直接不符；2087 的 tag 是 `niliu_chahui`，满足目录名相等，但 `creditsOf.isCircle('niliu_chahui')` 为真，违反 `:99` 的 `!isCircle`；同时 `disputed` 含 `Y:niliu_chahui`，违反 `:99` 的 `!disputed`。结果 `anchors=[]`。
   - 对 965、966 同理，唯一可能目录锚点仍是 2087，仍被同一条件排除；`anchors=[]`。
5. **直接跳过写入**：`:102` `if (anchors.length !== 1) continue;` 对三组均为真，因此跳过 `:103-111`，不会进入 `commit`，不会调用 `split-candidate.js`，不会移动文件，不会写账号或事件。空跑输出 `SKIP@L102 (anchors=0)` 与此一致。
6. **Y4 的保留**：账号 2087（Y，`niliu_chahui`，manual）不在三组的 `person` 中（其名 `niliu_chahui` 在 `work_meta` 中类型为 `circle`，只进 `groups`；若某个作品把它作为 `first` 个人名，`:74-76` 也会因等于 folder 跳过，且 `:86-88` 会因 `disputed` 清掉 `homeTags`）。`binding.js:120-127` 对人工绑定只做 `manual_binding_exists` 跳过，不会被自动写入覆盖。故 Y4/582 的当前账号、目录、跨站绑定都保持不变。
7. **Y1–Y3 的“迁出”结论**：当前代码**不会真正把 Y1–Y3 判为迁出并落盘**；它们只是在分组阶段被识别为“个人组、当前绑定在 582”，随后被锚点守卫提前拦截。空跑中的 `SKIP@L102` 就是当前代码对它们的最终分支。

### 4.3 若锚点条件满足时会走的路径（仅代码路径说明，不是整改建议）

`credit-import.js:111` 的 `commit` 会调用 `split-candidate.js:104-118`：`:99` 先按 `toFolderName(displayName).localName` 查找已有个人目录；没有则 `:107` `createArtist`；`:108` `writeBinding` 携带 `splitFrom`。在 `binding.js:148-164` 中会 `reassignAccount`、重置 `first_full_done=false`、`afterBind(..., {enrollStartup:true})` 加入抓取集合、并写 `binding_reassigned` 事件；`split-folder.js:16-64` 会移动原图、旋转 sidecar 与 `.mpkg`，`repo.transferFile` 转移记录；`credit-import.js:26` 对新 owner 调 `discoverArtist`。但本库当前被 `:102` 拦截，以上路径未发生。特别地，现有画师 920 的目录是 `三千`，不是 `laoan`，所以 `:99` 查不到 `laoan` 目录；即便解除拦截，也会新建画师而不是复用 920。

### 4.4 已知失败用例是否直接影响这条路径

依据 `artifacts/B05/live-7562eb7-20261217-234019/report-group-general-circle-gate.md:73-89`（本轮未重跑）：

| 失败用例 | 位置 / 根因 | 对 Y1–Y3 `anchors=0` 的影响 |
|---|---|---|
| `742` | 测试假 repo 缺 `classifiedSources()`，抛点在 `coop-credits.js:4` | **无直接影响**。生产 `src/server/identity/repository.js:49` 已导出 `classifiedSources`（`platform/priority.js:16-23`）；本库空跑使用真实仓储正常得到 `isCircle('niliu_chahui')=true`。 |
| `25` | 新 `independentAllowed`（`startup-arbitration.js:111,121`）令某长尾仲裁成为 pending | **无直接因果**。它改变的是仲裁后的候选/绑定状态；`credit-import.js:94-103` 的 `anchors` 只读现有账号行，不读 `independentAllowed`。它可能影响其他画师的启动仲裁，但不能解释 Y1–Y3 的锚点为 0。 |
| `835`、`640/835` | `binding.js:115-119` 同平台已有账号守卫返回 409 | **无直接因果**。Y1–Y3 在 `credit-import.js:102` 已跳过，未调用 `writeBinding`。假设拆分路径可用，`:108` 是带 `splitFrom` 的自动迁移：目标新画师尚无同平台账号，`:115` 条件不成立，且在 `:148-164` 走 `auto+split` 分支，而非失败用例中的第二次人工确认路径。 |

补充：当前工作树新增的合成覆盖 `tests/integration/identity/549-general-circle-identity.test.mjs:66-115` 使用的是 `home='ink'/'moss'`、`circle='cloud_press'/'blue_book'`，**目录名与社团名不同**，锚点账号的 tag 不是 circle；它没有覆盖本库“目录名 `niliu_chahui` 同时就是 confirmed circle”的形态。这解释了为何该合成用例的“circle anchor”负例通过，而真实库路径仍落入 `anchors=0`。

## 5. Q5：归类与证据强度

| 归类 | 结论 | 证据强度 | 依据 / 缺口 |
|---|---|---|---|
| **更改无效（逻辑缺陷）** | **主因，成立** | **高** | 真实库数据（目录名=社团名 `niliu_chahui`、唯一同名账号 2087、Y1–Y3 的 32 件作品均有 circle+personal 标签）叠加 `credit-import.js:96-102` 的 `!isCircle` 与 `!disputed` 两个排除条件，确定得到 `anchors=0`；只读空跑输出直接显示三组 `SKIP@L102`。不依赖进程是否到达该画师。 |
| **更改未应用（未部署/未触发/库未处理）** | **不能作为主因；部署层证据为中等且不充分** | 中低 | 启动时间 19:31:53 晚于身份源码修改 10:40–11:01，`启动R275.bat:62` 直接运行 `src\server\main.js`，倾向于已加载新后端；但无 stdout/模块加载记录，无法硬证。库里无整改产物只证明“没有落盘结果”，由于逻辑空跑也会无产物。|
| **被后续改动打断需重新调整** | **未见代码层证据；仅可作为时序不确定性** | 低/未证实 | 快启动改动没有删除 `startStartupJobs` 的 `splitLocal` 注入；`awaitingCheck` 只影响相似度/抓取；`crawl/startup.js` 分批只影响抓取登记。缺 19:31–20:55 的启动日志、582 逐画师访问日志；194 个 Y 无事实文件需网络补读，可能延迟 582 的 `splitLocal` 完成，但即使完成仍被 `anchors=0` 拦截。 |
| **数据库完全未被整改逻辑处理过** | **只能确认“无整改结果”，不能确认“未处理”** | 事实中/因果低 | `account`/`artist_folder`/`local_file`/`work_attribution`/`identity_event` 均无拆分结果；20:40 存在 `auto_skipped_bound`（但 HEAD 也有该事件），只能证明身份链有活动。缺 `splitLocal` 进入/各分支的运行时记录。 |

综合：**本次应归类为“更改无效（逻辑缺陷）”**；不是仅靠“未触发/未部署”就能解释。要在运行层面确认是否曾访问 582，当前缺少生产启动日志/逐画师发现 trace；但这不改变现代码对该库必然无法拆出 Y1–Y3 的结论。

## 6. Q6：与该问题相关、尚未实现的用户裁定项现状（不展开整改）

| 事项 | 当前事实与代码位置 | 真实库现状 |
|---|---|---|
| Y1–Y3 独立创建/复用画师档并迁移 | 拆分写入路径存在：`split-candidate.js:99-118`（找/建目录）、`binding.js:156-164`（重绑+重置首次全量+入抓取集合+事件）、`split-folder.js:16-64`（移动原图、sidecar、`.mpkg`）、`credit-import.js:26`（迁移后触发发现）。当前被 `credit-import.js:102` 拦截。 | 964/965/966 仍属 582；`first_full_done=0`；无 `loran/laoan/yue_(qtxyjiang)` 画师目录或 `.mpkg` 目录；247 个文件都在 `niliu_chahui/...`；无 `binding_reassigned`。 |
| 走完整导入与首次抓取 | 迁移路径 `binding.js:162` 会用 `enrollStartup:true` 触发入抓取集合；`credit-import.js:26` 调 `discoverArtist(owner)`。 | 无新拆分画师，故无新首次抓取；582 自身抓取任务仍在原画师下（最近有 `queued`/`running` 记录），964–966 的 `first_full_done` 仍为 0。 |
| 跨站绑定归原档者、不批量继承 | `binding.js:156-164` 只对 `splitFrom` 指定的单个原账号 `reassignAccount`；其他平台账号留在原画师；自动绑定不覆盖人工 `binding.js:120-127`。 | 582 仍持有 P 1574、TWITTER 4663–4665、BILIBILI 4661–4662、BLUESKY 4666–4667；Y4 2087/2088 保持 manual；无批量继承/迁移记录。 |
| 社团跨站含义 | `coop-credits.js:23-28` 对 confirmed society 或 `types[tag]==='circle'` 的标签归 `groups`，不归个人 `people`；`coop-credits.js:33-38` 把 groupIds 与 person 分开。 | `society.id=13 niliu_chahui confirmed`；`work_attribution` 0；无因本次整改产生的社团/画师归属变更。 |
| 下载按标签真实顺序跳过社团、个人落个人目录 | `coop-credits.js:20-38` 取 `people[0]` 为 personal first；`credit-import.js:31-38` `creditOwner` 在已绑定时返回 `personId`，未绑定则尝试识别；`download/card-resolver.js:138-143,176-180` 用 owner/credited；`download/service.js:151-163` 按 `credited` 选 personal folder。合成测试 `tests/integration/identity/472-coop-waterfall.test.mjs:76-113` 覆盖 circle+personal 顺序与 tiers，`:115-125` 覆盖首作者。门禁报告记录定向套件 101/101、合成补测 13/13（本轮未重跑）。 | **代码层已实现，真实库尚无拆分后生效证据**：Y1–Y3 仍绑 582，`credit-import.js:34` 对已绑定 `personId` 直接返回 582，所以这些作品在真实库下载仍落 `582/niliu_chahui`，不是个人目录；现有 `work_attribution` 0，无法从真实下载记录验证新归属。 |
| 数字目录、`old` 移动，“只保留一张图” | `HANDOFF-current-20261218.md:54` 明确“档位移动尚未实现”；`download/service.js:38-44` 仍按 tier 生成目标子路径；`:118-139` 的 `localCompleteOf` 在 artist 全部文件中按 contentKey/version 查已有完整图，`:214-215` 命中即返回 `local_complete`；`:217-219` 仅建新任务时用 `replacePath ?? freeNameFor`；`card-resolver.js:179-180` 只有 `force` 才给 `replacePath`。没有 tier 点击搬迁或 old 移动代码。 | 582 实际目录分布：`old` 189、根 40、`huge` 16、`3` 2；没有 `2/4/5` 目录；未发生迁图。 |
| P 等一手站多账号不误伤 | `binding.js:115-119` 同平台守卫只对 `repo.classifiedSources()` 中来源生效；`platform/priority.js:16-23` 集合为 Y/D/S/G/R34 等，不含 P/TWITTER；门禁报告 `:45` 记录 `1098-firstparty-multiple.test.mjs:8` 通过（本轮未重跑）。 | 582 的 P 账号 1574、TWITTER 3 个账号、BLUESKY 2 个账号仍保持绑定，没有被本次规则迁走。 |

## 7. 证据缺口与未做事项

- 未取得 19:31:53 启动进程的 stdout、模块加载表、PID 111292 的命令行/环境快照；只有 19:31:53 启动和 19:31:59 监听的既有报告，以及 20:40 的 `identity_event`。因此“新后端已加载”是时间线推断（中高），不是直接日志证据。
- 未取得 20:37 截图当时进程内存/正在执行的 discovery 轮次信息；`.data/r275.db` 在 20:55:15 后不再更新，当前已无法检查原进程（无 R275 node、无 3001 监听），不能据此确定进程精确退出时刻。
- 未联网补读 198 个 noFacts 文件（其中 194 个 Y 站）的标签；空跑只验证了 49 个已有 `work_meta` 事实。由于 Y1–Y3 的 32 件作品全部已有事实，`anchors=0` 已确定；网络补读只影响其余作品和耗时。
- 未重跑 472/549/539/1098 套件或全仓回归；相关测试结论引用既有门禁报告，明确标注“本轮未重跑”。未修改源码、测试、数据库或运行服务；本报告为唯一仓库写入。

## 8. 最高要求五项自证（按 AGENTS.md 原文判据）

1. **功能完整**：本次只读调研覆盖用户六问；Q1–Q6 均有真实库聚合、源码行号、只读空跑或时间线证据；缺口已单列（启动日志、582 逐画师 trace、198 个无事实文件的联网读取）。未改业务代码，故不涉及新增 seq 行为。
2. **模块化**：未新增模块、依赖边、`extends` 或全局状态；仅引用现有单一职责路径：信用解析 `coop-credits.js`、拆分导入 `credit-import.js` / `split-candidate.js`、绑定写入 `binding.js`、目录移动 `split-folder.js`。
3. **禁止补丁套补丁**：未改任何业务规则实现，未加覆写/旁路/兼容层；只定位现有权威实现 `credit-import.js:94-103` 的判定缺陷。
4. **禁止给不存在的东西加判定/校验**：未新增公开面、接口或校验；未增加不可达分支。
5. **必须留下良好的修改空间**：未改代码；报告把根因集中到锚点条件这一处，并区分“逻辑缺陷”与“未加载/未触发”的独立证据，后续处理无需在多个事实源重复表达。
