# Group Git 历史对比调研报告：抓取队列阻塞

## 任务边界

- 调研对象：`src/server/crawl/engine.js`、`task-drain.js`、`repository.js`、`scheduler.js` 及 `src/server/wiring/crawl-engine.js`。
- 对比基线：`7562eb7`、`7cf0198`、当前 `HEAD`。
- 当前 `HEAD`：`ceed3ed73e9c93de4c7d8812bd03c15f2f03fc37`（2026-12-22 20:44:46 +08:00）。
- 本报告只核对 Git 历史、源码差异和提交归因，不重新采样生产接口或 `.data/r275.db`。
- 未修改 `src/`、`tests/`、`.data/r275.db`，未启动、停止或重启生产服务。
- 开始时目标五个文件的工作树 diff 和暂存区 diff 均为空；本轮只新增本报告。

## 结论摘要

`7562eb7`、`7cf0198` 和当前 `HEAD` 都已具备队列阻塞调研指出的四类结构性条件。它们不是从这两个“正常抓取时期”到当前 `HEAD` 才新增的问题。

| 问题 | `7562eb7` | `7cf0198` | `HEAD` | Git 归因 |
| --- | --- | --- | --- | --- |
| `enqueueRescan` 无上限并发认领 | 存在 | 存在 | 存在 | `991ab04` 首次把顺序执行改为一次认领全部并并发执行；`8ba803a` 移除全局增量门禁并改为启动时并行泵，明显放大 |
| `claimPage` 不排除 `full-rescan` | 存在 | 存在 | 存在 | 语义从 `1f3a277` 的通用 `claimNext` 已存在；`3a94054` 拆成 `claimPage` 时原样保留；`991ab04` 双入口并发和 `7ac0f9a` 放宽 `full_history` 档位隔离使其影响扩大 |
| `running` 无租约、心跳、超时回收 | 存在 | 存在 | 存在 | `1f3a277` 起只有启动恢复；`05baf40` 只在认领时补 `updatedAt`；`2f6f446` 仅把启动恢复改成批量 SQL |
| `failed_retryable` 无上限/退避并持续累积 | 存在 | 存在 | 存在 | `1f3a277` 起 `failRetryable` 只累加 `fail_count`；`991ab04` 改为 task-drain 每轮重试一次；`8ba803a` 排除重扫任务；`7ac0f9a` 让同轮失败任务在重试时复用同一行 |

最重要的版本结论：

- `7562eb7 -> 7cf0198` 只有 `aa203ff` 改动了这五个文件；其改动集中在边界队列快照缓存、`firstOnly`、首次全量完成状态等，没有增加重扫并发上限，没有给 `claimPage` 加轮次过滤，没有增加运行租约，也没有增加失败上限或退避。
- `7cf0198 -> HEAD` 只有 `2f6f446` 和 `0246309` 改动了这些文件。`2f6f446` 给重扫认领循环增加 `setImmediate` 和失败回队屏障，但仍是一次清空可认领队列；`0246309` 只增加性能诊断包装。`scheduler.js` 在 `7cf0198..HEAD` 中无差异。
- `HEAD` 的五个目标文件与 `0246309` 完全相同；`ceed3ed` 未改动这些文件。

## 版本先后关系

已用 `git merge-base --is-ancestor` 核对，以下关系均成立：

```text
1f3a277 -> 991ab04 -> 05baf40 -> 7ac0f9a -> 3a94054 -> 8ba803a -> 7562eb7
         -> aa203ff -> 7cf0198 -> 2f6f446 -> 0246309 -> ceed3ed (HEAD)
```

关键提交：

| 提交 | 时间（+08:00） | 主题 |
| --- | --- | --- |
| `1f3a277ce89165bdccce186baa747204295f60a2` | 2026-11-11 07:04:21 | B04 M1: 抓取引擎与重扫队列 |
| `991ab047f041de21745123b6423198689f0f6920` | 2026-12-14 10:09:23 | 分站点队列与 task-drain 并发化 |
| `05baf40636a25fdc43bd355371ef695a3e5232a7` | 2026-12-15 19:20:56 | 多站点容量与启动恢复调整 |
| `7ac0f9ab88ccc8ec90f789f870d4d53ac4c95571` | 2026-12-15 23:43:18 | 解除档位互锁等 |
| `3a940542d6eafbb1d201fefcc1480eb842cd9a3d` | 2026-12-16 11:26:24 | 调度分页 `claimPage` |
| `8ba803ab82ad148a66968df1c3a7e773bd87b283` | 2026-12-17 20:21:23 | 重扫队列调整、移除全局增量门禁 |
| `7562eb7ad8bd2603e9f48775c1e3053e56bb06ea` | 2026-12-17 23:34:15 | 历史正常抓取基线一 |
| `aa203ffa97d569ca918d7ebad169f05484537189` | 2026-12-21 05:38:45 | 边界快照缓存、首次全量状态等 |
| `7cf0198f4620ebb7de1dae00d54c6f2124bfd8b5` | 2026-12-21 05:39:29 | 历史正常抓取基线二 |
| `2f6f44688f7e715455cb9db9cdcd6694f433d365` | 2026-12-22 16:49:01 | 性能重构；重扫循环加 `setImmediate`/`claimed` |
| `024630974c80cc0b3e12dec454b5982b534c6cb0` | 2026-12-22 17:50:17 | 看门狗与队列诊断包装 |
| `ceed3ed73e9c93de4c7d8812bd03c15f2f03fc37` | 2026-12-22 20:44:46 | 当前 `HEAD` |

目标文件在基线之间的提交只有：

```text
7562eb7..7cf0198:
aa203ff 2026-12-21 05:38:45 +08:00 feat: finalize R275 product remediation and validation gates

7cf0198..HEAD:
2f6f446 2026-12-22 16:49:01 +08:00 perf: complete Rust hotspot migration, shortcut fast-start, resolution filter UI, and L3 gate
0246309 2026-12-22 17:50:17 +08:00 feat(perf): add lock-free watchdog stall stack and queue diagnostics
```

## 精确差异统计

```text
git diff --stat 7562eb7 7cf0198 -- <五个文件>
 src/server/crawl/engine.js     | 62 +++++++++++++++++++++++++++++++++++++-----
 src/server/crawl/repository.js |  7 +++--
 src/server/crawl/scheduler.js  | 24 ++++++++++++----
 src/server/crawl/task-drain.js |  3 +-
 4 files changed, 81 insertions(+), 15 deletions(-)

git diff --stat 7cf0198 HEAD -- <五个文件>
 src/server/crawl/engine.js        | 21 +++++++++++++++------
 src/server/crawl/repository.js    | 41 ++++++++++++++++++++++-----------------
 src/server/crawl/task-drain.js    |  2 +-
 src/server/wiring/crawl-engine.js | 23 +++++++++++++++++++---
 4 files changed, 59 insertions(+), 28 deletions(-)

git diff --stat 7562eb7 HEAD -- <五个文件>
 src/server/crawl/engine.js        | 83 +++++++++++++++++++++++++++++++++++++------
 src/server/crawl/repository.js    | 48 +++++++++++++++----------
 src/server/crawl/scheduler.js     | 24 ++++++++---
 src/server/crawl/task-drain.js    |  5 ++-
 src/server/wiring/crawl-engine.js | 23 +++++++++--
 5 files changed, 140 insertions(+), 43 deletions(-)
```

`0246309..HEAD` 对五个目标文件无差异。

## 完整 Git diff：`7562eb7 -> HEAD`

```diff
diff --git a/src/server/crawl/engine.js b/src/server/crawl/engine.js
index e7d46a6..f799991 100644
--- a/src/server/crawl/engine.js
+++ b/src/server/crawl/engine.js
@@ -77,6 +77,7 @@ export function createEngine({
     // 事实只描述「本轮真实发生了什么」：取到多少条、处理到哪、是否走完、取数结果与观测时刻；
     // 不据此推算任何统计数（计数口径仍只在 counters.js）。
     const state = {
+      ...(progress.firstOnly && { firstOnly: true }),
       account: progress.account ?? 0,
       record: progress.record ?? 0,
       facts: { ...(progress.facts ?? {}) },
@@ -186,6 +187,13 @@ export function createEngine({
       }
 
       async function processCatalog(a, factKey, records, start) {
+        // Reuse one queue snapshot for this task's work loop so each record
+        // boundary does not enumerate every queued task again.
+        let boundaryQueuedRows = [];
+        let competingRows = new Set();
+        let boundaryQueueCount = null;
+        let boundaryChecked = false;
+        let boundaryYield = false;
         for (let r = start; r < records.length; r += 1) {
           // D019-3 插队点＝作品步进边界：先持久化进度，再问调度器是否让位；
           // 让位时当前进行中作品已抓完（上一轮步进已推进游标），本作品待接续后重跑。
@@ -194,12 +202,39 @@ export function createEngine({
           await persist();
           const current = repository.getTask(task.id);
           if (current.status === 'failed_terminal') return;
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
@@ -215,7 +250,9 @@ export function createEngine({
         // 该账号本轮取数已走完（不是「整个任务完成」）：遍历结束只对这一来源成立。
         state.account = a;
         state.record = records.length;
-        state.facts[factKey] = exhaustedFact(state.facts[factKey], { processed: records.length });
+        const fact = exhaustedFact(state.facts[factKey], { processed: records.length });
+        if (records.some(record => record.pagesPending || record.onlineValidDetail === false)) fact.incomplete = true;
+        state.facts[factKey] = fact;
         await persist();
       }
       // R5-B01：complete（任务置 done）与 afterTask（发布/结算/关轮）同属确定落库写点，
@@ -224,6 +261,17 @@ export function createEngine({
       // 719：收尾写 done 前复核真实状态；已被终止的任务不得被完成写回 done。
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
@@ -255,19 +303,28 @@ export function createEngine({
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
diff --git a/src/server/crawl/repository.js b/src/server/crawl/repository.js
index 8cff4d3..d2a6886 100644
--- a/src/server/crawl/repository.js
+++ b/src/server/crawl/repository.js
@@ -1,8 +1,8 @@
 // 010 迁移表（crawl_round / crawl_task / crawl_task_event / crawl_work / rescan_queue /
 // crawl_round_stat）与 013 迁移表（port_observation，M3）的唯一写者（方案 §3.2-1、§4）。
-// 域内模块（rounds/scheduler/gates/queue/engine/counters/settlement/port-observer/routes）一律
-// 经本文件读写，不各自持 SQL 写路径；跨域只读走本文件导出的查询函数。
+// 域内模块经本文件读写，跨域只读走导出的查询函数。
 // 011 的 log_entry 不归本文件（唯一写者＝logs/journal.js）。
+import { createFirstFullState } from '../identity/first-full.js';
 import { createStatements } from '../db/statements.js';
 import { withTransaction } from '../db.js';
 import { createTaskEventRepository } from './task-event-repository.js';
@@ -33,10 +33,14 @@ export function createCrawlRepository(db) {
   const { one, all, run } = createStatements(db);
 
   return {
+    ...createFirstFullState(db),
     transaction: (fn) => withTransaction(db, fn),
     recordRescanExecution(rescanId, roundId) {
       run('INSERT OR IGNORE INTO rescan_execution_round (rescan_id, round_id) VALUES (?, ?)', rescanId, roundId);
     },
+    recoverRescans(now) {
+      run("UPDATE rescan_queue SET status='queued', updated_at=? WHERE status IN ('running','failed_retryable')", now);
+    },
 
     // 015 crawl_participation（341—347/362—364/383）：按表边界独立成模块，读面仍合并在本对象。
     ...createParticipation(db),
@@ -96,14 +100,6 @@ export function createCrawlRepository(db) {
         roundId, artistId, roundId, artistId,
       ).complete === 1;
     },
-    // CLOSING-27：本轮登记过的画师（启动补发枚举输入，不含资格判定——资格唯一入口
-    // 仍是 artistScanComplete）。
-    listRoundArtistIds(roundId) {
-      return all(
-        'SELECT DISTINCT artist_id FROM crawl_task WHERE round_id = ? ORDER BY artist_id',
-        roundId,
-      ).map((row) => row.artist_id);
-    },
     // CLOSING-27：可结算轮次＝未关闭且（settling 或仍有待发布行）。
     listPublishableRounds() {
       return all(
@@ -114,7 +110,9 @@ export function createCrawlRepository(db) {
       );
     },
     listActiveRounds() {
-      return all("SELECT * FROM crawl_round WHERE status != 'closed' ORDER BY id");
+      return all(`SELECT DISTINCT r.id, t.artist_id FROM crawl_task t
+        JOIN crawl_round r ON r.id = t.round_id
+        WHERE r.status != 'closed' ORDER BY r.id, t.artist_id`);
     },
     hasRunningWork() {
       return one(`SELECT EXISTS(SELECT 1 FROM crawl_task WHERE status = 'running')
@@ -165,7 +163,7 @@ export function createCrawlRepository(db) {
     },
     queuedPriorities(selected, boundaryTier) {
       const statuses = boundaryTier ? `status='queued'` : `status IN ('queued','yielding')`;
-      const query = `SELECT id, artist_id, tier FROM crawl_task WHERE ${statuses}`;
+      const query = `SELECT id, artist_id, tier, progress_json FROM crawl_task WHERE ${statuses}`;
       if (!selected) return all(`${query} ORDER BY id`);
       const chosen = `artist_id IN (SELECT value FROM json_each(?))`;
       const ids = JSON.stringify([...selected]);
@@ -207,10 +205,11 @@ export function createCrawlRepository(db) {
     countActiveCrawlTasks() {
       return one(`SELECT COUNT(*) AS n FROM crawl_task WHERE status IN ${ACTIVE_TASK_STATES}`).n;
     },
-    updateTask(id, { status, tier, progressJson, failCount, updatedAt }) {
+    updateTask(id, { status, scope, tier, progressJson, failCount, updatedAt }) {
       const fields = [];
       const args = [];
       if (status != null) { fields.push('status = ?'); args.push(status); }
+      if (scope != null) { fields.push('scope = ?'); args.push(scope); }
       if (tier != null) { fields.push('tier = ?'); args.push(tier); }
       if (progressJson !== undefined) { fields.push('progress_json = ?'); args.push(progressJson); }
       if (failCount != null) { fields.push('fail_count = ?'); args.push(failCount); }
@@ -244,6 +243,14 @@ export function createCrawlRepository(db) {
     listWorksByState(roundId, states, artistId) {
       const marks = states.map(() => '?').join(', ');
       const artist = artistId === undefined ? [] : [artistId];
+      if (roundId === null) {
+        return all(
+          `SELECT w.round_id, w.work_id, w.artist_id, w.source
+           FROM crawl_round r CROSS JOIN crawl_work w ON w.round_id = r.id
+           WHERE w.release_state IN (${marks}) ${artist.length ? 'AND w.artist_id = ?' : ''}
+           ORDER BY r.id, w.id`, ...states, ...artist,
+        );
+      }
       return all(
         `SELECT * FROM crawl_work WHERE round_id = ? AND release_state IN (${marks})
           ${artist.length ? 'AND artist_id = ?' : ''} ORDER BY id`, roundId, ...states, ...artist,
@@ -253,8 +260,6 @@ export function createCrawlRepository(db) {
     listWorksByRound(roundId) {
       return all('SELECT * FROM crawl_work WHERE round_id = ? ORDER BY id', roundId);
     },
-    // B05 §3.3：瀑布流消费 released 集合需逐轮枚举（gates.releaseSet(roundId) 的入参序列）；
-    // 只读 id，不复制已发布判定（唯一入口仍是 gates.releaseSet）。
     listRoundIds() {
       return all('SELECT id FROM crawl_round ORDER BY id').map((r) => r.id);
     },
@@ -354,11 +359,14 @@ export function createCrawlRepository(db) {
     claimNextRescan(artistId) {
       return withTransaction(db, () => {
         const artist = artistId == null ? [] : [artistId];
-        const entry = one(`SELECT * FROM rescan_queue q WHERE q.status = 'queued'
-          ${artist.length ? 'AND q.artist_id = ?' : ''}
-          AND NOT EXISTS (SELECT 1 FROM crawl_task t JOIN crawl_round r ON r.id = t.round_id
-            WHERE t.artist_id = q.artist_id AND t.status IN ${ACTIVE_TASK_STATES} AND r.kind = 'incremental')
-          ORDER BY q.artist_id IN artist_selection DESC, q.id LIMIT 1`, ...artist);
+        // Rank narrow keys first. Probe task history only until the first eligible artist.
+        const entry = one(`SELECT id FROM (
+          SELECT id, artist_id FROM rescan_queue WHERE status = 'queued'
+          ${artist.length ? 'AND artist_id = ?' : ''}
+          ORDER BY artist_id IN artist_selection DESC, id LIMIT -1
+        ) q WHERE NOT EXISTS (SELECT 1 FROM crawl_task t JOIN crawl_round r ON r.id = t.round_id
+          WHERE t.artist_id = q.artist_id AND t.status IN ${ACTIVE_TASK_STATES} AND r.kind = 'incremental')
+          LIMIT 1`, ...artist);
         if (!entry) return null;
         run("UPDATE rescan_queue SET status = 'running', updated_at = ? WHERE id = ?", Date.now(), entry.id);
         return this.getRescan(entry.id);
diff --git a/src/server/crawl/scheduler.js b/src/server/crawl/scheduler.js
index 1658f65..3f3f5a4 100644
--- a/src/server/crawl/scheduler.js
+++ b/src/server/crawl/scheduler.js
@@ -53,9 +53,16 @@ export function createScheduler({ repository, isSelected, selectionSnapshot, clo
     // 判定本体即上方 tierFor，单一实现）。
 
     // 619：抓取任务正在进行时连续触发不重复创建相同任务——该画师存在进行中任务即返回既有行。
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
@@ -63,7 +70,8 @@ export function createScheduler({ repository, isSelected, selectionSnapshot, clo
         scope,
         now: clock(),
       });
-      return { task, created: true };
+      const queued = firstOnly ? repository.updateTask(task.id, { progressJson: JSON.stringify({ firstOnly }) }) : task;
+      return { task: queued, created: true };
     },
 
     // 取下一个可执行任务：候选集合＝queued＋yielding，档位升序、同档按 id 升序（FIFO，
@@ -101,11 +109,17 @@ export function createScheduler({ repository, isSelected, selectionSnapshot, clo
 
     // D019-3 插队点＝作品（图片）步进边界：存在更高档排队任务时，当前任务落 yielding
     // （进度由 engine 在边界先行持久化），返回 true 表示本轮到此让位。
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
       if (!higher) return false;
       if (!defer) stage('save', () => repository.updateTask(task.id, { status: 'yielding' }));
diff --git a/src/server/crawl/task-drain.js b/src/server/crawl/task-drain.js
index 0468daf..6b41285 100644
--- a/src/server/crawl/task-drain.js
+++ b/src/server/crawl/task-drain.js
@@ -3,7 +3,8 @@ import { progressFactKey } from './source-progress.js';
 
 export function pendingGroups(accounts, progress) {
   const pending = Array.from(accounts.keys()).filter(index => {
-    const { platform, accountUid } = accounts[index];
+    const { platform, accountUid, status, first_full_done } = accounts[index];
+    if (status === 'archived' || (progress.firstOnly && first_full_done)) return false;
     return !progress.facts?.[progressFactKey(platform, accountUid)]?.exhausted;
   });
   return Map.groupBy(pending, index => accounts[index].platform);
@@ -26,7 +27,7 @@ export function createTaskDrain({
 
   async function run() {
     const retried = new Set();
-    publishing.promoteSettledArtists();
+    if (!isImportPending()) publishing.promoteSettledArtists();
     for (;;) {
       if (error && !active.size) throw error;
       const changed = Promise.withResolvers();
diff --git a/src/server/wiring/crawl-engine.js b/src/server/wiring/crawl-engine.js
index 460b768..f6a0515 100644
--- a/src/server/wiring/crawl-engine.js
+++ b/src/server/wiring/crawl-engine.js
@@ -23,6 +23,7 @@ export function createCrawlEngineWiring({
   onArtistProgress,
   publishPanel,
   publishCrawl,
+  perfDiagnostics = null,
 }) {
   const engine = createEngine({
     repository: crawlRepo,
@@ -49,13 +50,25 @@ export function createCrawlEngineWiring({
     publishCrawl,
   });
 
+  perfDiagnostics?.registerContextProvider?.('crawlEngine', () => ({
+    hasPortWaiters: engine.hasPortWaiters(),
+  }));
+
+  const runWith = (name, detail, fn) => (
+    perfDiagnostics?.runInContext
+      ? perfDiagnostics.runInContext({ kind: 'task', name, detail }, fn)
+      : fn()
+  );
+
   // 认领同步落 running，后续提交可立即唤醒其他站点。
-  const pump = () => engine.enqueueRescan().catch(err => console.error('rescan run failed', err));
+  const pump = () => runWith('crawl.rescan_pump', null, () => engine.enqueueRescan())
+    .catch(err => console.error('rescan run failed', err));
 
   // 进页链：crawlQueue.submit 仍是唯一提交路径，提交后触发执行。
   const rescanQueue = {
     submit(artistId) {
       const result = crawlQueue.submit(artistId);
+      perfDiagnostics?.scheduleEvent?.('rescan', 'submit', { artistId, merged: result?.merged === true });
       publishPanel?.({ kind: 'crawl-status', artistId });
       pump();
       return result;
@@ -63,9 +76,13 @@ export function createCrawlEngineWiring({
   };
 
   function onCoverReady(detail) {
-    return engine.onCoverReady(detail).catch((error) => console.error('crawl cover recovery failed', error));
+    return runWith('crawl.cover_ready', { workId: detail?.workId ?? null }, () => engine.onCoverReady(detail))
+      .catch((error) => console.error('crawl cover recovery failed', error));
   }
 
-  const runTasks = () => Promise.all([engine.runTasks(), pump()]);
+  const runTasks = () => Promise.all([
+    runWith('crawl.run_tasks', null, () => engine.runTasks()),
+    pump(),
+  ]);
   return { engine, rescanQueue, runTasks, onCoverReady };
 }
```

## 完整 Git diff：`7cf0198 -> HEAD`

```diff
diff --git a/src/server/crawl/engine.js b/src/server/crawl/engine.js
index 87f62d2..f799991 100644
--- a/src/server/crawl/engine.js
+++ b/src/server/crawl/engine.js
@@ -303,19 +303,28 @@ export function createEngine({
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
diff --git a/src/server/crawl/repository.js b/src/server/crawl/repository.js
index 406daac..d2a6886 100644
--- a/src/server/crawl/repository.js
+++ b/src/server/crawl/repository.js
@@ -1,7 +1,6 @@
 // 010 迁移表（crawl_round / crawl_task / crawl_task_event / crawl_work / rescan_queue /
 // crawl_round_stat）与 013 迁移表（port_observation，M3）的唯一写者（方案 §3.2-1、§4）。
-// 域内模块（rounds/scheduler/gates/queue/engine/counters/settlement/port-observer/routes）一律
-// 经本文件读写，不各自持 SQL 写路径；跨域只读走本文件导出的查询函数。
+// 域内模块经本文件读写，跨域只读走导出的查询函数。
 // 011 的 log_entry 不归本文件（唯一写者＝logs/journal.js）。
 import { createFirstFullState } from '../identity/first-full.js';
 import { createStatements } from '../db/statements.js';
@@ -39,6 +38,9 @@ export function createCrawlRepository(db) {
     recordRescanExecution(rescanId, roundId) {
       run('INSERT OR IGNORE INTO rescan_execution_round (rescan_id, round_id) VALUES (?, ?)', rescanId, roundId);
     },
+    recoverRescans(now) {
+      run("UPDATE rescan_queue SET status='queued', updated_at=? WHERE status IN ('running','failed_retryable')", now);
+    },
 
     // 015 crawl_participation（341—347/362—364/383）：按表边界独立成模块，读面仍合并在本对象。
     ...createParticipation(db),
@@ -98,14 +100,6 @@ export function createCrawlRepository(db) {
         roundId, artistId, roundId, artistId,
       ).complete === 1;
     },
-    // CLOSING-27：本轮登记过的画师（启动补发枚举输入，不含资格判定——资格唯一入口
-    // 仍是 artistScanComplete）。
-    listRoundArtistIds(roundId) {
-      return all(
-        'SELECT DISTINCT artist_id FROM crawl_task WHERE round_id = ? ORDER BY artist_id',
-        roundId,
-      ).map((row) => row.artist_id);
-    },
     // CLOSING-27：可结算轮次＝未关闭且（settling 或仍有待发布行）。
     listPublishableRounds() {
       return all(
@@ -116,7 +110,9 @@ export function createCrawlRepository(db) {
       );
     },
     listActiveRounds() {
-      return all("SELECT * FROM crawl_round WHERE status != 'closed' ORDER BY id");
+      return all(`SELECT DISTINCT r.id, t.artist_id FROM crawl_task t
+        JOIN crawl_round r ON r.id = t.round_id
+        WHERE r.status != 'closed' ORDER BY r.id, t.artist_id`);
     },
     hasRunningWork() {
       return one(`SELECT EXISTS(SELECT 1 FROM crawl_task WHERE status = 'running')
@@ -247,6 +243,14 @@ export function createCrawlRepository(db) {
     listWorksByState(roundId, states, artistId) {
       const marks = states.map(() => '?').join(', ');
       const artist = artistId === undefined ? [] : [artistId];
+      if (roundId === null) {
+        return all(
+          `SELECT w.round_id, w.work_id, w.artist_id, w.source
+           FROM crawl_round r CROSS JOIN crawl_work w ON w.round_id = r.id
+           WHERE w.release_state IN (${marks}) ${artist.length ? 'AND w.artist_id = ?' : ''}
+           ORDER BY r.id, w.id`, ...states, ...artist,
+        );
+      }
       return all(
         `SELECT * FROM crawl_work WHERE round_id = ? AND release_state IN (${marks})
           ${artist.length ? 'AND artist_id = ?' : ''} ORDER BY id`, roundId, ...states, ...artist,
@@ -256,8 +260,6 @@ export function createCrawlRepository(db) {
     listWorksByRound(roundId) {
       return all('SELECT * FROM crawl_work WHERE round_id = ? ORDER BY id', roundId);
     },
-    // B05 §3.3：瀑布流消费 released 集合需逐轮枚举（gates.releaseSet(roundId) 的入参序列）；
-    // 只读 id，不复制已发布判定（唯一入口仍是 gates.releaseSet）。
     listRoundIds() {
       return all('SELECT id FROM crawl_round ORDER BY id').map((r) => r.id);
     },
@@ -357,11 +359,14 @@ export function createCrawlRepository(db) {
     claimNextRescan(artistId) {
       return withTransaction(db, () => {
         const artist = artistId == null ? [] : [artistId];
-        const entry = one(`SELECT * FROM rescan_queue q WHERE q.status = 'queued'
-          ${artist.length ? 'AND q.artist_id = ?' : ''}
-          AND NOT EXISTS (SELECT 1 FROM crawl_task t JOIN crawl_round r ON r.id = t.round_id
-            WHERE t.artist_id = q.artist_id AND t.status IN ${ACTIVE_TASK_STATES} AND r.kind = 'incremental')
-          ORDER BY q.artist_id IN artist_selection DESC, q.id LIMIT 1`, ...artist);
+        // Rank narrow keys first. Probe task history only until the first eligible artist.
+        const entry = one(`SELECT id FROM (
+          SELECT id, artist_id FROM rescan_queue WHERE status = 'queued'
+          ${artist.length ? 'AND artist_id = ?' : ''}
+          ORDER BY artist_id IN artist_selection DESC, id LIMIT -1
+        ) q WHERE NOT EXISTS (SELECT 1 FROM crawl_task t JOIN crawl_round r ON r.id = t.round_id
+          WHERE t.artist_id = q.artist_id AND t.status IN ${ACTIVE_TASK_STATES} AND r.kind = 'incremental')
+          LIMIT 1`, ...artist);
         if (!entry) return null;
         run("UPDATE rescan_queue SET status = 'running', updated_at = ? WHERE id = ?", Date.now(), entry.id);
         return this.getRescan(entry.id);
diff --git a/src/server/crawl/task-drain.js b/src/server/crawl/task-drain.js
index fef1aba..6b41285 100644
--- a/src/server/crawl/task-drain.js
+++ b/src/server/crawl/task-drain.js
@@ -27,7 +27,7 @@ export function createTaskDrain({
 
   async function run() {
     const retried = new Set();
-    publishing.promoteSettledArtists();
+    if (!isImportPending()) publishing.promoteSettledArtists();
     for (;;) {
       if (error && !active.size) throw error;
       const changed = Promise.withResolvers();
diff --git a/src/server/wiring/crawl-engine.js b/src/server/wiring/crawl-engine.js
index 460b768..f6a0515 100644
--- a/src/server/wiring/crawl-engine.js
+++ b/src/server/wiring/crawl-engine.js
@@ -23,6 +23,7 @@ export function createCrawlEngineWiring({
   onArtistProgress,
   publishPanel,
   publishCrawl,
+  perfDiagnostics = null,
 }) {
   const engine = createEngine({
     repository: crawlRepo,
@@ -49,13 +50,25 @@ export function createCrawlEngineWiring({
     publishCrawl,
   });
 
+  perfDiagnostics?.registerContextProvider?.('crawlEngine', () => ({
+    hasPortWaiters: engine.hasPortWaiters(),
+  }));
+
+  const runWith = (name, detail, fn) => (
+    perfDiagnostics?.runInContext
+      ? perfDiagnostics.runInContext({ kind: 'task', name, detail }, fn)
+      : fn()
+  );
+
   // 认领同步落 running，后续提交可立即唤醒其他站点。
-  const pump = () => engine.enqueueRescan().catch(err => console.error('rescan run failed', err));
+  const pump = () => runWith('crawl.rescan_pump', null, () => engine.enqueueRescan())
+    .catch(err => console.error('rescan run failed', err));
 
   // 进页链：crawlQueue.submit 仍是唯一提交路径，提交后触发执行。
   const rescanQueue = {
     submit(artistId) {
       const result = crawlQueue.submit(artistId);
+      perfDiagnostics?.scheduleEvent?.('rescan', 'submit', { artistId, merged: result?.merged === true });
       publishPanel?.({ kind: 'crawl-status', artistId });
       pump();
       return result;
@@ -63,9 +76,13 @@ export function createCrawlEngineWiring({
   };
 
   function onCoverReady(detail) {
-    return engine.onCoverReady(detail).catch((error) => console.error('crawl cover recovery failed', error));
+    return runWith('crawl.cover_ready', { workId: detail?.workId ?? null }, () => engine.onCoverReady(detail))
+      .catch((error) => console.error('crawl cover recovery failed', error));
   }
 
-  const runTasks = () => Promise.all([engine.runTasks(), pump()]);
+  const runTasks = () => Promise.all([
+    runWith('crawl.run_tasks', null, () => engine.runTasks()),
+    pump(),
+  ]);
   return { engine, rescanQueue, runTasks, onCoverReady };
 }
```

## 问题一：`enqueueRescan` 无上限并发认领

### 原始实现

`1f3a277` 的初版是串行执行，不是并发洪峰：

```js
// 1f3a277:src/server/crawl/engine.js:136-144
async function enqueueRescan({ retryPass = false } = {}) {
  for (;;) {
    if (repository.countActiveIncrementalTasks() > 0) return;
    const entry = repository.claimNextRescan();
    if (!entry) break;
    await executeRescanEntry(entry);
  }
  const retry = repository.promoteFailedRescan();
  if (retry && !retryPass) await enqueueRescan({ retryPass: true });
}
```

### 首次引入：`991ab04`

该提交把循环内 `await executeRescanEntry(entry)` 改成收集 `jobs` 后一次 `Promise.all`，并删除了 wiring 中的重扫泵单飞包装：

```diff
// 991ab04:src/server/crawl/engine.js
+  async function enqueueRescan() {
+    if (isImportPending() || repository.countActiveIncrementalTasks() > 0) return;
+    const jobs = [];
+    for (;;) {
+      const entry = repository.claimNextRescan();
+      if (!entry) break;
+      jobs.push(runEntry(entry));
+    }
+    await Promise.all(jobs);
+  }

// 991ab04:src/server/wiring/crawl-engine.js
-  // 重扫执行触发（626/631/632）……单飞保证
-  const rescanRuns = (() => { /* running + pending 单飞 */ })();
+  // 认领同步落 running，后续提交可立即唤醒其他站点。
+  const pump = () => engine.enqueueRescan().catch(err => console.error('rescan run failed', err));
```

因此，“一次 `enqueueRescan` 把当前所有可认领重扫全部并发拉起”是在 `991ab04` 首次出现，而不是 `1f3a277`。

### 放大：`8ba803a`

该提交同时做了三项放大变化：

```diff
// 8ba803a:src/server/crawl/engine.js
-  async function enqueueRescan() {
-    if (isImportPending() || repository.countActiveIncrementalTasks() > 0) return;
+  async function enqueueRescan(artistId) {
+    if (isImportPending()) return;
     const jobs = [];
     for (;;) {
-      const entry = repository.claimNextRescan();
+      const entry = repository.claimNextRescan(artistId);
       if (!entry) break;
       jobs.push(runEntry(entry));
     }
     await Promise.all(jobs);
   }

// 8ba803a:src/server/crawl/repository.js
-    countActiveIncrementalTasks() { /* 全局活跃增量计数 */ },
+    claimNextRescan(artistId) {
+      // 改为按画师排除 active incremental，但没有全局上限
+    }

// 8ba803a:src/server/wiring/crawl-engine.js
-  const runTasks = () => engine.runTasks().then(pump);
+  const runTasks = () => Promise.all([engine.runTasks(), pump()]);
```

影响是：

1. 全局“任一活跃增量即不再启动重扫泵”的门禁被移除，改为仅按画师排除增量任务。
2. 完成一个增量任务后，`engine.js` 会调用 `enqueueRescan(task.artist_id)`；此时不再受其他画师活跃增量任务阻止。
3. 启动时 `runTasks()` 从“普通任务 drain 完成后再泵重扫”改为与重扫泵并行。
4. 重扫泵仍未设置并发上限，也仍未进入 `task-drain` 的 `active` 容量账本。

### 当前实现：`2f6f446` 保留无上限语义

当前 `HEAD` 的 `src/server/crawl/engine.js:303-319`：

```js
async function enqueueRescan(artistId) {
  if (isImportPending()) return;
  const jobs = [];
  const claimed = Promise.withResolvers();
  try {
    while (!isImportPending()) {
      const entry = repository.claimNextRescan(artistId);
      if (!entry) break;
      jobs.push(runEntry(entry, claimed.promise).then(() => null, reason => ({ reason })));
      await new Promise(setImmediate);
    }
  } finally {
    claimed.resolve();
  }
  const failed = (await Promise.all(jobs)).find(Boolean);
  if (failed) throw failed.reason;
}
```

`setImmediate` 只是让出事件循环，不是并发槽位；`claimed` 只延迟本轮失败项的回队，不是任务租约或上限。认领循环仍会持续到 `claimNextRescan` 返回空。

结论：首次引入并发洪峰为 `991ab04`；`8ba803a` 移除全局门禁、增加启动并行和按增量完成继续泵，是主要放大点；`2f6f446` 没有封顶。

## 问题二：`claimPage` 不排除 `full-rescan`

### 语义起点：`1f3a277`

初版 `scheduler.claimNext()` 从全部 `queued/yielding` 任务中认领，没有按轮次种类排除重扫任务：

```js
// 1f3a277:src/server/crawl/scheduler.js:43-51
claimNext() {
  let best = null;
  for (const task of repository.listTasksByStatus(['queued', 'yielding'])) {
    const tier = reTier(task);
    if (!best || tier < best.tier) best = { task, tier };
  }
  if (!best) return null;
  repository.updateTask(best.task.id, { status: 'running' });
  return repository.getTask(best.task.id);
}
```

### 显式查询：`3a94054`

该提交引入 `claimPage` 作为分页认领查询，只保留状态、档位和 id 条件，没有 join `crawl_round` 或排除 `rescan_execution_round`：

```diff
// 3a94054:src/server/crawl/repository.js
+    claimPage(tier, after, limit) {
+      return all(`SELECT id, artist_id, tier, scope, progress_json FROM crawl_task
+        WHERE id > ? AND tier = ? AND status IN ('queued','yielding') ORDER BY id LIMIT ?`, after, tier, limit);
+    },
```

当前 `HEAD` 的 `src/server/crawl/repository.js:174-176` 仍是同一条件。

### 双入口及放大

- `991ab04` 的重扫泵通过 `executeRescanEntry` 直接取得/创建任务并写 `running`，不经过 `scheduler.claimNext`；普通 `task-drain` 又可通过 `claimPage` 认领同一批 `full-rescan` 任务。
- `7ac0f9a` 进一步把 `full_history` 的跨档隔离关闭：

```diff
// 7ac0f9a:src/server/crawl/task-drain.js
- return tiers.every(current => current === tier || (row.scope === 'full_history' && current < tier));
+ return row.scope === 'full_history' || tiers.every(current => current === tier);
```

这不会让 `claimPage` 排除重扫任务，反而使 `scope='full_history'` 的 tier 3 重扫任务可在已有其他档位运行时继续获准。

结论：漏掉重扫过滤不是 `3a94054` 才产生的业务条件；它在 `1f3a277` 的通用认领中已经存在，`3a94054` 把同一条件搬入 `claimPage`。`991ab04` 的双执行入口使同批任务更可能被两条路径分别置为 `running`。

## 问题三：`running` 无租约、心跳或超时回收

### 原始实现：`1f3a277`

初版只有启动恢复：

```js
// 1f3a277:src/server/crawl/scheduler.js:78-82
recover() {
  for (const task of repository.listTasksByStatus(['running', 'yielding'])) {
    repository.updateTask(task.id, { status: 'queued' });
  }
}
```

没有定时器、租约字段、心跳续约或运行中 stale reaper。

### 后续变化没有改变恢复模型

`05baf40` 增加认领时间写入和启动批量回队：

```diff
// 05baf40:src/server/crawl/scheduler.js
- repository.updateTask(best.task.id, { status: 'running' });
+ return repository.updateTask(best.task.id, { status: 'running', updatedAt: clock() });

// 05baf40:src/server/crawl/repository.js
+ requeueInterrupted(now) {
+   run("UPDATE crawl_task SET status='queued', updated_at=? WHERE status IN ('running','yielding')", now);
+ },
```

但 `updatedAt` 仍只是认领时刻。当前 `src/server/crawl/engine.js:85-87` 的进度持久化只写 `progressJson`：

```js
const persist = (patch = {}) => stage('save', () => repository.updateTask(task.id, {
  progressJson: JSON.stringify({ ...state, ...patch }),
}));
```

当前 `src/server/crawl/scheduler.js:165-167` 仍只有：

```js
recover() {
  repository.requeueInterrupted(clock());
}
```

`2f6f446` 只把 `queue.recover()` 的逐条更新改成 `repository.recoverRescans(now)` 的单条批量 SQL，仍由启动恢复调用，语义相同。

结论：无运行租约/心跳/超时回收从 `1f3a277` 即存在；后续 `05baf40` 增加了“认领时时间戳”，`2f6f446` 优化了“启动时恢复”，但都没有引入运行中超时回收。

## 问题四：`failed_retryable` 无上限、无退避并持续累积

### 原始实现：`1f3a277`

初版失败写点只递增 `fail_count`：

```js
// 1f3a277:src/server/crawl/scheduler.js:69-74
failRetryable(task, reason) {
  repository.appendTaskEvent({ taskId: task.id, ts: clock(), kind: 'failure', detail: { reason } });
  repository.updateTask(task.id, { status: 'failed_retryable', failCount: task.fail_count + 1 });
}
```

同版 `runTasks` 在队列耗尽后把所有 `failed_retryable` 写回 `queued`，每轮外部 drain 再次尝试；没有上限、退避时间或终态升级。

### 后续编排变化

- `991ab04` 引入 `task-drain.js`，使用每轮 `retried` Set，保证同一轮 drain 对每个失败任务只回队一次；没有增加最大失败次数或退避。
- `8ba803a` 把普通 drain 的失败重试改为排除重扫任务：

```diff
// 8ba803a:src/server/crawl/task-drain.js
- const failed = repository.listTasksByStatus(['failed_retryable'])
+ const failed = repository.listTasksByStatus(['failed_retryable'], { excludeRescans: true })
```

- `7ac0f9a` 使 `ensureTask` 在同一轮重试时复用已有 `failed_retryable` 行：

```diff
// 7ac0f9a:src/server/crawl/repository.js
- findActiveTaskByArtist(artistId) {
+ findActiveTaskByArtist(artistId, retryRound = null) {
    return one(
-     `SELECT * FROM crawl_task WHERE artist_id = ? AND status IN ${ACTIVE_TASK_STATES} ORDER BY id LIMIT 1`,
-     artistId,
+     `SELECT * FROM crawl_task WHERE artist_id = ? AND (status IN ${ACTIVE_TASK_STATES}
+       OR (round_id = ? AND status = 'failed_retryable')) ORDER BY id LIMIT 1`,
+     artistId, retryRound,
    ) ?? null;
  }
```

因此重复失败会继续累加同一任务的 `fail_count`。

### 当前状态

- `src/server/crawl/scheduler.js:146-160` 的 `failRetryable` 仍只追加失败事件并把 `fail_count + 1`，没有上限、退避或 `updatedAt`。
- `src/server/crawl/task-drain.js:118-124` 仍只在每轮 drain 中回队普通失败任务一次。
- `src/server/crawl/engine.js:321-332` 对重扫条目最多立即再试一次；第二次失败后把 `rescan_queue` 写回 `queued`，但底层 `crawl_task` 仍可能是 `failed_retryable`，下次重扫可复用并继续增加失败次数。

结论：无上限/退避从 `1f3a277` 即存在；`991ab04` 改变重试编排，`8ba803a` 改变重扫任务由谁重试，`7ac0f9a` 改变失败行的复用方式，但没有消除累积条件。

## 对“历史正常版本 vs 当前版本”的最终判断

1. `7562eb7` 和 `7cf0198` 都已经包含四类问题对应的结构条件；不能把当前阻塞简单归因于这两个基线之后的新提交。
2. 如果以 `7562eb7` 为正常基线，最关键的队列洪峰机制实际上来自其之前的 `991ab04` 和 `8ba803a`。
3. `7562eb7 -> 7cf0198` 的 `aa203ff` 只改变边界队列查询缓存、`firstOnly`、首次全量完成等，不改变上述四项控制语义。
4. `7cf0198 -> HEAD` 的 `2f6f446` 改善认领循环让出和失败回队时序，但仍是“清空可认领重扫队列”的无上限模型；`0246309` 只增加诊断上下文，未改变控制语义。
5. 本报告是 Git 源码事实归因，不替代队列阻塞调研报告中的生产快照，也不能单独证明某一条具体运行中任务卡在哪个 Promise/端口。

## 复核命令

```text
git status --short --branch
git log -5 --oneline
git diff -- <五个目标文件>
git diff --cached -- <五个目标文件>
git merge-base --is-ancestor 7562eb7 7cf0198
git merge-base --is-ancestor 7cf0198 HEAD
git log --reverse --format="%h %ci %s" 7562eb7..7cf0198 -- <五个目标文件>
git log --reverse --format="%h %ci %s" 7cf0198..HEAD -- <五个目标文件>
git diff --stat 7562eb7 HEAD -- <五个目标文件>
git diff 7562eb7 HEAD -- <五个目标文件>
git diff 7cf0198 HEAD -- <五个目标文件>
git show 1f3a277 -- src/server/crawl/engine.js src/server/crawl/repository.js src/server/crawl/scheduler.js
git show 991ab04 -- src/server/crawl/engine.js src/server/crawl/task-drain.js src/server/crawl/repository.js src/server/crawl/scheduler.js src/server/wiring/crawl-engine.js
git show 05baf40 -- src/server/crawl/repository.js src/server/crawl/scheduler.js src/server/crawl/task-drain.js
git show 7ac0f9a -- src/server/crawl/repository.js src/server/crawl/task-drain.js
git show 3a94054 -- src/server/crawl/repository.js src/server/crawl/scheduler.js src/server/crawl/task-drain.js
git show 8ba803a -- src/server/crawl/engine.js src/server/crawl/task-drain.js src/server/crawl/repository.js src/server/crawl/scheduler.js src/server/wiring/crawl-engine.js
git show aa203ff -- src/server/crawl/engine.js src/server/crawl/task-drain.js src/server/crawl/repository.js src/server/crawl/scheduler.js
git show 2f6f446 -- src/server/crawl/engine.js src/server/crawl/task-drain.js src/server/crawl/repository.js src/server/crawl/scheduler.js
git show 0246309 -- src/server/wiring/crawl-engine.js
```

## 状态与剩余事项

- 状态：只读 Git 历史调研完成；本报告为事实交付，不是整改、验收或发布结论。
- 已完成：三个版本完整对比、目标文件提交链路、四项问题的首次出现/放大/保留提交定位。
- 未执行：生产接口/数据库重采样、运行态堆栈确认、修复实现、产品测试、验收。
- 下一步：由主控/Astra 基于本报告与 `report-group-queue-blocking-survey.md` 决定是否授权队列整改。
