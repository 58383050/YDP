# report-r35t-a

范围：仅 `src/web/waterfall/similarity-session.js` 两处小改；用例在既有 `tests/unit/waterfall/689-reorder-fact.test.js`。

## 改动 1 · 核证响应必须同 roundId

- 改前实测：`node --test tests/unit/waterfall/689-reorder-fact.test.js`
  - `✖ 689 核证响应 roundId 不一致：不发通知`
  - `AssertionError: 1 !== 0`（通知数 1，期望 0）
- 改后实测：同命令
  - `✔ 689 核证响应 roundId 不一致：不发通知`
- 用例名：`689 核证响应 roundId 不一致：不发通知`
- 实现位置：`src/web/waterfall/similarity-session.js:161`
  - 条件由 `completed?.status !== 'completed'` 改为
    `completed?.status !== 'completed' || completed.roundId !== roundId`
  - 走原失败分支 `queueForRetry` + `scheduleHead` + `return 'failed'`，不 notify。
- 文件字节数：
  - `src/web/waterfall/similarity-session.js` 16340 B
  - `tests/unit/waterfall/689-reorder-fact.test.js` 3286 B

## 改动 2 · 首次重试 5000 ms

- 改前实测：`node --test tests/unit/waterfall/689-reorder-fact.test.js`
  - `✖ 689 首次重试等待 5000ms`
  - `AssertionError: 10000 !== 5000`（首次 `setTimeout` 实测 10000 ms）
- 改后实测：同命令
  - `✔ 689 首次重试等待 5000ms`
- 用例名：`689 首次重试等待 5000ms`
- 实现位置：`src/web/waterfall/similarity-session.js:82`
  - `queueForRetry` 首次登记不再 `(undefined ?? 0) + 1`：
    `const nextAttempts = existing ? existing.attempts + 1 : attempts;`
  - 首次 `attempts` 保持调用方传入的 `0`，`scheduleRetry` 的
    `Math.min(5000 * 2 ** (item.attempts ?? 0), 60000)` 得到 5000 ms；
    后续同轮失败经 `existing.attempts + 1` 递增。
- 文件字节数：同上。

## 绿态汇总

`node --test tests/unit/waterfall/689-reorder-fact.test.js`

```
tests 4
pass 4
fail 0
```

邻接会话/重试用例：

`node --test tests/unit/waterfall/1041-verify-retry.test.js tests/unit/waterfall/684-retry-slot.test.js tests/unit/waterfall/1041-apply-result.test.js tests/unit/waterfall/1041-complete-once.test.js`

```
tests 9
pass 9
fail 0
```
