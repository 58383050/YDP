# report-r37 · B05 M5 整改（S-03 残留 / G-01 扩员 / N-04 重复编码）

依据：`artifacts/B05/review-m5/B05M5-build-second-r15.md`（FAIL 3：S-03、G-01、N-04）；
原文 `artifacts/B05/m5-plan.md:685`、`:692④`。
改动面：`src/web/waterfall/similarity-session.js`、`src/server/similarity/{cluster,repository}.js`
与 `tests/unit/waterfall/688-s03-offpage-timer.test.js`、`tests/unit/similarity/684-group-identity.test.js`。
未触碰 `src/server/misc-search/**`、`src/web/misc-search/**`、`tests/*/misc-search/**`。

## C1（S-03 残留）DONE — 定时唤醒在离页后不得核证

反例复现（r15 §2-S-03 原文探针，仓根 `node <探针>`，改前）：

```text
{"untilUnmount":2,"afterInFlightGets":3}
```

改法（`similarity-session.js`）：

- `scheduleRetry` 的 timer 回调 `refreshRetryTimers.delete(artistId)` 之后加
  `if (appliedSubscribers.size === 0) return;`——到期时已无人值守即不入链。
- 但 r15 的回例是「到期回调先出队并入链，随后才注销订阅者」，只加入口判定仍会发出第三条 GET
  （实测：仅加上条时同一探针仍 `afterInFlightGets:3`）。故唤醒按
  `enqueueFlush(artistId, { baseline:false, requireViewer:true })` 入链，
  `flushForArtist` 执行时再判一次 `requireViewer && appliedSubscribers.size === 0 ⇒ return`。
  两处判定保障不同的时点（入链时 vs 上链执行时），是同一要求的两个必经关卡，不是同一不变量重复校验：
  入链后队列可能跨过注销时刻。
- 唤醒不产生新事实，只为重放；槽保留在 `pendingRefresh`，由下次 mount 的 flush 重放。

改后同一探针：

```text
{"untilUnmount":2,"afterInFlightGets":2}
```

用例 `688-s03-offpage-timer.test.js` 新增
`S-03 到期回调先出队再注销：离页后不得再发 GET`
（首次核证失败登记 timer → 正常 open 发起第二次 GET 并挂起 → 手动触发 timer 回调 → 注销最后订阅者
→ 放行在途 GET → 断言 `gets.length === 2`）。

红态（只回退本条改动，保留新用例）：

```text
not ok 3 - S-03 到期回调先出队再注销：离页后不得再发 GET
  AssertionError: 已入链的唤醒在离页后不得再发 GET
    3 !== 2
```

绿态：`688-s03-offpage-timer.test.js` 3/3 pass。

## C2（G-01 扩员）DONE — 按成员重叠保留簇 id

反例复现（r15 §2-G-01 真 SQLite 探针，改前）：

```text
G01-expansion {"before":[{"id":"c1","anchor":2,"members":[2,3]}],"after":[{"id":"c2","anchor":1,"members":[1,2,3]}],
"events":[{"clusterId":"c1",...},{"clusterId":"c2",...}]}
```

改法（`repository.js:replaceClusters`）：

1. 整体替换前读旧行
   `SELECT c.id AS id, m.work_id AS workId, m.page_key AS pageKey FROM similarity_cluster c
    JOIN similarity_cluster_member m ON m.cluster_id = c.id WHERE c.round_id = ?`，
   成员键一律 `clusterKey(...)` → `oldIdByMember`。
2. 每个新簇统计成员命中旧 id 的计数，产出 `{index, oldId, count}`；
   按 `count` 降序、`oldId` 升序分配，命中最多的新簇先认领，`usedIds` 挡住同一旧 id 被两个新簇复用；
   未认领到的新簇自增。锚点不再作保号键（扩员换锚点即丢号）。
3. `changedClusterOf` 判据未改：扩员使成员签名变化仍恰发一条事件，纯重入仍不发。

改后同一探针：

```text
G01-expansion {"before":[{"id":"c1","anchor":2,"members":[2,3]}],"after":[{"id":"c1","anchor":1,"members":[1,2,3]}],
"events":[{"clusterId":"c1",...},{"clusterId":"c1",...}]}
```

用例 `684-group-identity.test.js` 新增
`G-01 扩员：1×2 并入既有 2×3 后旧 clusterId 仍可解析`
（页 1 封面先 `pending` 只落 2×3 → 就绪后 1×2 匹配、1×3 不匹配 →
`after[0].id === oldId`、成员 `[1,2,3]`、扩员这一步恰一条事件且其 `clusterId === oldId`）。

红态（把 `oldIdByMember.set(...)` 置空，保留新用例）：

```text
✖ G-01 重入：同一成员集合两次物化后 clusterId 不变且可解析
✖ G-01 增量：第三次物化只发新增簇，旧簇 id 不变
✖ G-01 扩员：1×2 并入既有 2×3 后旧 clusterId 仍可解析
ℹ tests 3 / pass 0 / fail 3
```

绿态：`684-group-identity.test.js` 3/3 pass。

## C3（N-04）PARTIAL — repository 已单一编码；目录内仍有先存编码不在本次可改范围

改法：`repository.js` 引入 `import { clusterKey } from './cluster.js';`，
旧簇成员键与新簇成员键一律 `clusterKey(...)`，本文件不再拼 `${workId}|${pageKey}`。

改后（派单原文命令）：

```text
> rg -n '\$\{.*workId.*\}\|' src/server/similarity
src/server/similarity\cluster.js:8:  return `${workId}|${pageKey ?? ''}`;
src/server/similarity\pairing.js:14:  return `${left.workId}|${left.pageKey ?? ''}|${right.workId}|${right.pageKey ?? ''}`;
src/server/similarity\pairing.js:18:  return `${page.workId}|${page.pageKey ?? ''}`;
```

本批可改的三个文件内已只剩一处：

```text
> rg -n '\$\{.*workId.*\}\|' src/server/similarity/cluster.js src/server/similarity/repository.js
src/server/similarity\cluster.js:8:  return `${workId}|${pageKey ?? ''}`;
```

未闭合部分登记（不在派单可改清单内，mtime 2026-11-20 16:59，早于 r15 候选）：

- `pairing.js:18` `pageKeyOf(page)` 与 `clusterKey` 是同一页身份编码，宜改为复用 `clusterKey`；
- `pairing.js:14` `pairKeyOf` 是「页对键」（两页事实），不是页身份，可改为由 `clusterKey` 组合，不同事实。

建议另派一条小改（`pairing.js` 引入 `clusterKey`、删 `pageKeyOf`、`pairKeyOf` 以其组合）后，
派单原命令方可只命中 `cluster.js:8`。本次遵守文件白名单，未改 `pairing.js`。

用例：无新增行为断言；`684-group-identity`、`684-live-group-event` 全绿（见 gate）。

## 硬约束与 gate

8 条已对齐断言未改；`689-http-sse-contract:218`／`1068:59` 口径保持 r15 认定形态；
无新增 `extends`、无新增模块级可变状态；`changedClusterOf` 未改。

```text
> node --test
ℹ tests 1339 / pass 1338 / fail 0 / skipped 1

> node tools/verify-batch-plan.mjs   → PASS V1–V7
> node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
> node tools/verify-batch-table.mjs B05 → PASS BATCH-TABLE B05
> node tools/verify-readers.mjs      → PASS ZERO-READER keys=1193

> 单文件 >20000 B（.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）
COUNT=0

similarity-session.js 19450 B / cluster.js 6501 B / repository.js 15424 B
```

## 五项自证

1. 功能完整：C1、C2 各有红→绿用例；C3 的编码收敛落在 repository 两处（`rg` 证据如上）。
2. 模块化：`repository` 依赖 `cluster` 的纯函数导出，方向单向；`cluster.js` 未变（SHA-256 仍
   `807c48f187414db315295f0eb574173caf702b8b98786ebad616fa2778349481`）；无新增状态持有者。
3. 禁止补丁套补丁：簇保号只有一个实现（`replaceClusters`），未另建迁移层；S-03 只改唤醒链，未加旁路。
4. 无多余判定：无新增公开面无调用方；`requireViewer` 仅 timer 唤醒一处写入，有真实执行时读者。
5. 修改空间：页身份编码在相似域只剩 `clusterKey` 一处（本批可改范围）；簇 id 归属由成员重叠单点决定。
