# B05 M5 方案 · 整改 r22（F02 可达链、指纹指针）

- 改前对象（r21）：**131915 B / 680 行 / SHA-256 `3e6c0cca026b70d3e2dd8515a65b2e6261963b134df70da7ca37cbb398f98527`**。
- 改后对象：整文件 **132391 B / 680 行 / SHA-256 `34a5f59d0189f784ed7b9764e9cdde933ec227ca3a156a9f8f6323087d0eb3e7`**；正文 **132273 B / 678 行 / `9ab23052d2e6de328918d1171584f2d5f29ec898e86939d1191c1d77cecdeda6`**。

## 一、B21-01：F02 改为 queued T1 的可达链

### 1.1 改动前后

改前 `:617` 的 F02 段：

```text
E1 开 H1、T1 failed_retryable；E1 自动重试开 H2、T2 成功 E1 done，T1 仍留 H1；E2（origin=H2）开 H3 时 `ensureTask` 复用 T1（task.round_id=H1），`bindRescanExecutionRound(E2,H1)` 必须追加而非 H3；H1 的候选在 E2（以及 E1 若仍未终态）期间零发布/零迁移，直到对应 E2 真正 done；断言 H1 被查询命中、H3 不被绑定。
```

改后 `:617` 的 F02 段：

```text
E1 开 H1；T1 首条记录失败后由 engine.runTasks 收尾回队（engine.js:188—191，:190 先于 :191 retryPass 判断）置 `queued`，drain 结束时 T1 仍 `queued`、`round_id=H1`（不是 failed_retryable），E1 队列项 failed_retryable；E2（origin=H1）开 H3 时 `ensureTask` 在 scheduler.js:55—57 看到 active `queued` T1（`repository.js:10` 的 ACTIVE_TASK_STATES 含 queued）并复用 T1（task.round_id=H1）；`bindRescanExecutionRound(E2,H1)` 必须命中，`(E2,H3)` 不存在或存在也不影响 H1 的阻塞判定；H1 的候选在 E2（以及 E1 若仍未终态）期间零 candidate→gate_pending、零发布，直到对应 E2 真正 done；断言 H1 被查询命中、H3 不被绑定。
```

### 1.2 为什么 queued 才可达

- `src/server/crawl/engine.js:188—191`：收尾先取 `failed_retryable` 行，`:190` 将其更新为 `queued`，随后才在 `:191` 判断 retryPass；因此 T1 可处于 queued 且 `round_id` 仍为 H1。
- `src/server/crawl/scheduler.js:55—57`：`ensureTask` 查 `repository.findActiveTaskByArtist(artistId)`，存在 active 行即复用。
- `src/server/crawl/repository.js:10`：`ACTIVE_TASK_STATES` 为 queued/running/yielding；`:111—115` 按该集合查 active 行。
- 故 E2 实际复用 queued 的 T1，绑定必须为 `(E2,H1)`；不再使用 `T1=failed_retryable`，也不依赖不成立的复用。

### 1.3 与 684 表述的关系

`:618` 原句「failed_retryable 不算 active 但算未定」补充限定：这里说的是**新建/ensureTask 的 active 复用集合**（`repository.js:10`）；`failed_retryable` 仍属未定（`roundHasUnsettledTasks`，`repository.js:61—67`），两口径用途不同，不构成矛盾。

## 二、B21-02：指纹指针

- 改前 `:675`：整文件实测另记于 `m5-plan-remediation-r19.md` 末行。
- 改后 `:675`：整文件实测另记于 `artifacts/B05/m5-plan-remediation-r22.md` 末行。
- 本报告末行记录整改后整文件实测；方案 `M5_PLAN: PASS-READY` 记录正文口径，两个口径各自回环。

## 三、改动面与实测

本轮只改：

- `artifacts/B05/m5-plan.md:617`：F02 反例段。
- `artifacts/B05/m5-plan.md:618`：684 的 active 口径限定半句。
- `artifacts/B05/m5-plan.md:675`：指纹指针 r19→r22。
- `artifacts/B05/m5-plan.md:680`：末行指纹重算。

`§1` 30 行、§2.4 协议、F01 体与 O1/O2 均未改。实测：

- U+FFFD：**0**。
- 孤立 LF：**0**；BEL 及其它 C0：**0**；CRLF：**680**。
- 改动涉及的两条表格行 `:617`／`:618` 均为两列、各 3 个表格竖线；异常表格竖线：**0**。
- 结构不变量：标题 17、数字行 70、`M5_PLAN` 1、`completeRound({ roundId, reordered })` 1、§7 `[选择]` 16、§1 30 seq 连续。

## 四、双口径指纹

- 正文（末行及其前导 CRLF 均不计入）：**132273 B / 678 行 / SHA-256 `9ab23052d2e6de328918d1171584f2d5f29ec898e86939d1191c1d77cecdeda6`**；与方案末行 `M5_PLAN: PASS-READY` 三项一致。
- 整文件：**132391 B / 680 行 / SHA-256 `34a5f59d0189f784ed7b9764e9cdde933ec227ca3a156a9f8f6323087d0eb3e7`**；本报告末行记录同值。

REMEDIATION_R22: DONE bytes=132391 lines=680 sha256=34a5f59d0189f784ed7b9764e9cdde933ec227ca3a156a9f8f6323087d0eb3e7
