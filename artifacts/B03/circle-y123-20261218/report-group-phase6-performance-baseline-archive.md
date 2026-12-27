# B03 · 第6阶段｜启动性能与网络调度预先基准测试存档

**任务**：按第6阶段完整范围，预先摸索并编写可执行基准/测试，最终以相对仓库路径的可应用统一 diff 存档。本单**仅设计并执行测试**，不做产品整改、不重启实机、不跑全仓门禁、不应用到共享工作树、不提交/发布。

**产出**（仅两处写盘，均在获准范围）：
- 补丁：`artifacts/B03/circle-y123-20261218/phase6-performance-baseline-tests.patch`（18188 B，SHA256 `561CFEF246A9204FDD7BCBBDB34C6EF5698B0A193DEE2C0849D5F0761C6EDA85`）
- 本报告：`artifacts/B03/circle-y123-20261218/report-group-phase6-performance-baseline-archive.md`

**基线**：代码 HEAD `7562eb7`（`git log -3 --oneline`）。共享工作树存在并行任务未提交改动：`git diff --stat` 计 55 文件 +1779/−1026（tracked）；`640-*.test.mjs` 等为未跟踪新文件。本单未暂存、未清理、未改动任何其他文件；补丁的“改动前”内容取自共享工作树当前测试文件（见 §2 核对）。

**口径**：所有执行均在隔离副本 `D:\tmp\codeg-r275-phase6-baseline`（node_modules 以 junction 复用；src/tests 启动时复制；独立数据目录 + `R275_PORT=0` 临时端口；不触碰生产 `.data`、凭据、图片、共享 dist）。判据以 `pending-user-requirements-20261219.md` 16 项最终裁决（尤其第 16 项检查期下载）、`report-group-phase6-performance-inventory.md` 与本单派单为准。

---

## 1. 补丁范围与文件清单

补丁只含第6阶段测试及必要夹具，**无产品代码**。全部 < 20000 B（单文件 20 KB 上限）。

| 文件 | 类型 | 字节 | 说明 |
|---|---|---|---|
| `tests/integration/library/640-scale-fixture.mjs` | 修改 | 3606（原 3241） | 夹具补齐 `account`（`binding_origin='auto'` + `binding_evidence` catalog_tag）与 `work_meta`（`types` 标记 Reader 为 artist）。不改断言，仅补数据，使 640 桌面用例在当前身份实现下可达下载分支。 |
| `tests/integration/platform/239-site-isolation.test.mjs` | 修改 | 2253（原 2178） | `tick(100)`→`tick(299)`+断言仍单起发+`tick(1)`+断言双起发。按 G 每口独立 300 ms 口窗裁决纠偏旧预期，保留“R34/G 分别计槽与冷却”原断言。 |
| `tests/integration/platform/phase6-performance-baseline.test.mjs` | 新增 | 5043 | 调度/限流基准 3 例：R34 全站 1000 ms 共享起始时钟；G 每口 300 ms 独立口窗；G+R34 共口不互阻。 |
| `tests/integration/download/phase6-checking-period-pending.test.mjs` | 新增 | 4231 | 裁决 16 服务层契约 3 例：立即受理为待处理→不建单→条件满足转下载任务→失败保留。 |
| `tests/integration/library/phase6-checking-period-execution.test.mjs` | 新增 | 5178 | 裁决 16 真实桌面子进程 3 例：检查期点击受理、检查前不写盘、检查失败明确提示（**含 2 例真实红态缺口**，见 §5）。 |

**未纳入补丁**：`tests/integration/library/640-fast-start.test.mjs` 已恢复原样（SHA256 `12EB05DDD9E57A0FBC69ED12E2AF00A31A155213B880B4E1FC95F2EA291B59D8`，与共享树一致），仅借其做红→绿对照，不修改。

---

## 2. 应用与内容一致性核验

- 干净目录（`git init` + 原样 `tests/`）执行 `git apply --check --whitespace=error-all phase6-performance-baseline-tests.patch` → 退出码 **0**（无空白错误）。
- `git apply` 实际应用后，逐文件将应用结果与隔离副本按 UTF-8、CRLF→LF 归一比较 → 5/5 **MATCH**。
- 补丁“改动前”内容与共享工作树当前 `640-scale-fixture.mjs`、`239-site-isolation.test.mjs` 归一比较 → 两者均 **norm-equal True**，保证在共享树可直接 `git apply`。
- 补丁仅含 5 个 `diff --git` 段，无 probe/scratch 残留。

---

## 3. 红态→绿态证据（实际输出）

### 3.1 640 快启动（借原用例做夹具对照，不改用例）
固定夹具后 7/7 绿；换回原夹具即红，证明夹具 `account`/`work_meta` 是当前身份实现下 640 下载分支可达的前提。

- **RED（原夹具）**：`node --test tests/integration/library/640-fast-start.test.mjs`
  - `AssertionError [ERR_ASSERTION]: {"accepted":true,"created":false,"reason":"source_deferred"}`
  - 位置 `640-fast-start.test.mjs:169`（`assert.equal(result.created, true, ...)`），退出码 1，pass 6 / fail 1。
- **GREEN（补丁夹具）**：同一命令 → pass 7 / fail 0，含
  - `✔ 640 desktop serves writes, events and paged covers while quick_check is pending`（~13.5 s）
  - `✔ 640 failed desktop quick_check takes business routes offline on the same port`（~3.5 s）

### 3.2 239 共口隔离纠偏
- **RED（旧 `tick(100)`）**：`actual: [['G',7897]]` / `expected: [['G',7897],['G',7897]]`（line 46），退出码 1。
- **GREEN（补丁 `tick(299)`+`tick(1)`）**：`node --test tests/integration/platform/239-site-isolation.test.mjs` → pass 2 / fail 0：
  - `✔ 239 同站独占出口，Twitter 与 P 可双向复用同一 IP`
  - `✔ 821 共享 7897 的 R34 与 G 分别计槽和冷却`

### 3.3 调度/限流基准（新增，当前绿）
`node --test tests/integration/platform/phase6-performance-baseline.test.mjs` → pass 3 / fail 0：
- `✔ phase6 R34 全站共享起始时钟，空闲第二口不得绕过 1000 ms`
- `✔ phase6 G 每口独立 300 ms 口窗，两 G 口同批同时起发`
- `✔ phase6 G 与 R34 共口不互阻，各自维持自身间隔与吞吐`（1000 ms 内 R34 起 2、G 两口合计 ≥8，G 同口间隔 ≥299，R34 相邻 ≥999）

相邻既有实机口径 `821-worker-rate.test.mjs`（参考，不重复）→ pass 3 / fail 0，实测间隔：D `[802,807,809]`、G `[308,310,311]`、R34 `[1013,1009,1005]`。

### 3.4 检查期待处理契约（新增，当前绿）
`node --test tests/integration/download/phase6-checking-period-pending.test.mjs` → pass 3 / fail 0：
- `✔ phase6 检查期点击下载立即受理为待处理，不建单也不冒充完成`（receipt `{accepted:true,created:false,reason:'source_deferred'}`，无任务行，panel `waiting`，历史空，已挂自动重试）
- `✔ phase6 检查通过且归属确定后自动执行：等待项转下载任务并清除等待`（task `pending`，`listDeferred` 清空，panel `pending`）
- `✔ phase6 来源仍不可达时等待项保留，不得写成完成或新建任务`（仍 `waiting`，重挂）

### 3.5 检查期真实桌面行为（新增，**1 绿 2 红：真实缺口**）
`node --test tests/integration/library/phase6-checking-period-execution.test.mjs` → pass 1 / fail 2：
- `✔ phase6 failed check reports failure and never completes the held click`（健康 `db_corrupt`，panel 404，未写盘）
- `✖ phase6 checking period accepts click and shows pending before verification`：`actual 'running'` / `expected 'pending'`（line 76）
- `✖ phase6 checking period does not execute download before verification`：`true !== false`（line 86，检查通过前已写盘）

---

## 4. 缺口根因（只读观察，未整改）

裁决 16 要求“立即接受并展示待处理任务，检查通过且归属确定后自动执行；检查失败明确提示”。当前实现与服务层契约（§3.4 全绿）一致，但**真实桌面路径在 `quick_check` 期间即执行下载**：

- `src/server/main.js:444` `startDownloads()` 在 `:445` `if (!await verified)` **之前**调用；下载 runner 的 `pump()`（`src/server/download/runner.js:32-33`）仅受 `isImportPending()` 约束，不受 `awaitingCheck` 约束（`awaitingCheck` 仅进 `backgroundPaused`，见 `main.js:242-243`，用于 library/crawl）。
- 因此检查期内 `pending` 任务被 `pump()` 直接执行 → panel 显示 `running`（line 76 红）、文件被写（line 86 红）。

**这是真实产品缺口，不是制造红态**：测试表达裁决 16 的真实行为预期，如实记录为“未实现/待整改”，不计为通过。修复方向（供后续 astra 整改参考，本单不动）：`startDownloads()` 应移到 `await verified` 成功之后，或下载 runner 在 `awaitingCheck` 时暂缓 `pump()`。

---

## 5. 须保留断言与不重复事实

- 239 保留“R34 与 G 分别计槽和冷却”原断言与“Twitter/P 同站独占出口、跨站可复用 IP”负例/正向。
- 640 夹具仅补数据，不改任何 `640-fast-start` 断言；红态由原夹具对照证明，不迁就实现。
- 不重复既有已覆盖事实：封面/预览/详情/下载优先级与 `visible>imminent>rest` 由 `tests/unit/platform/port-pool-dispatch.test.js`、`tests/integration/cover/746-visible-priority-and-pool-tier.test.js`、`tests/integration/preview/95-admission-priority.test.mjs` 负责，本补丁不重写同一规则（避免同一事实多处表示）。

---

## 6. 缺测与依赖（后续启用时处理）

1. **真实生产首屏与 T+0/5/10/15**：属实机取证，需构建完成 + 真实快捷方式 + 独立数据目录，主控按 §7 执行，本单未采样。
2. **全仓门禁**（`node --test --test-concurrency=1`、四条结构校验器、20 KB 扫描、`git diff --check`）：本单不跑，留待启用阶段。
3. **R34 多口并发**：基准用例以 mock 定时器覆盖“全站单时钟”语义；真实多口墙钟吞吐需实机复核。
4. **接口漂移**：当前其他阶段在途，`src/server` 真实接口将变化；启用时须重新核对 `main.js` 下载启动顺序、`download/runner.js` 门控与 `deferred-request`/`service` 契约后再执行。
5. **检查期执行缺口（§4）**：依赖 astra 整改；整改前 §3.5 两例保持红态为真实缺陷记录。

---

## 7. 后续启用/重验方式

```powershell
# 1) 在共享工作树应用补丁（仅在获准启用时）
git apply artifacts/B03/circle-y123-20261218/phase6-performance-baseline-tests.patch
# 2) 隔离数据目录 + 空闲端口后执行本阶段测试
$env:R275_DATA_DIR = "<独立测试目录>"
node --test tests/integration/platform/phase6-performance-baseline.test.mjs
node --test tests/integration/download/phase6-checking-period-pending.test.mjs
node --test tests/integration/library/phase6-checking-period-execution.test.mjs   # 预期 §3.5 两例待整改
node --test tests/integration/library/640-fast-start.test.mjs
node --test tests/integration/platform/239-site-isolation.test.mjs
# 3) 接口漂移后重核 §6.4 再判定
```

**结论**：第6阶段可执行基准/测试已编写并隔离验证：调度/限流、检查期待处理契约、640/239 纠偏均绿；检查期真实执行路径存在 2 例真实红态缺口（`main.js:444` 早于 `await verified` 启动下载），已如实记录为未实现、待整改。补丁仅归档，未应用到共享工作树、未提交/发布、未跑全仓门禁。等待主控按授权启用及实机验收。