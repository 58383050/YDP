# B10 M3 W3 复审整改（seq 515 F01／下载用例等待 F02）

状态：**F01、F02 已改，全部未验证**。红态、绿态都没有跑出来，不能记为转绿，也不能记为收口。

## 0. 依据与环境

- BATCH=B10，SEQ=515；MUTATE 与 APPROVAL 按派单。
- 红线：`REVIEW.md`。
- W3 复审报告原文**未读到**：`Glob`／`Grep` 不可用，按猜测路径未命中。F01／F02 的问题陈述取自派单正文。
- `PowerShell`、`Bash`、`Glob`、`Grep` 全部返回 `EUNKNOWN: unknown error, uv_spawn`（开工、改前、改后多次重试）。`Read`／`Edit`／`Write` 可用。

## 1. F01：同名跨来源误报改名

问题类别：需求行为失真（把“胜出来源改变”当成“现用名改变”）。

根因：`applyNameOrder` 只比较胜出来源。新来源给出同一个名字时，`repository.setCurrentName` 直接返回、什么也没写（`identity/repository.js:128`），计数仍加一，`http/routes.js:87` 因此发出 `panel-changed`。

反例（先于产品改动写入）：`tests/integration/settings/515-name-priority-notice.test.mjs` 新增第二条用例，用真实 `main.js` 进程与 SSE。

| 步骤 | 入口 | 期望累计通知数 |
|---|---|---|
| 只有同名画师，名称序换成 X 在前 | `PUT /api/settings/source-priorities` | 0 |
| 换回原序 | `POST /api/settings/preference-package/apply` | 0 |
| 加一位两来源异名画师，再换 X 在前 | 设置保存 | 1 |
| 换回原序 | 偏好包应用 | 2 |

读码推算：旧实现在第一步得 1，应为红。**未实跑，红态未证实。**

改法：`identity/names.js` 的 `applyNameOrder` 在写入前后各读一次现用名，只在两者不同时计数。判定取持久化结果，不在 `names.js` 复述仓储的同名规则。

- 两个入口都经 `prepareReorder().commit()`（`platform/priority.js:116-121`）到同一个 `onNameOrder`，所以只改一处。
- 事务边界、“胜出来源未变则不动”的判定、事件名与载荷均未改。
- `repository.js`、`main.js`、`http/routes.js` 本单未改；`setCurrentName` 返回值契约不变，其他身份调用方不受影响。
- `applyNameOrder` 返回值的读者：已读到的只有 `http/routes.js:87`；`515-legacy-source-keys.test.mjs:24` 只作回调传入，不读值。未能全仓检索。

## 2. F02：固定次数等待

问题类别：用固定事件循环轮数等待线程池上的异步结果。派单记载 720 已实测红（本席未复现）。

改法：三处删除本地 `until`，改用既有 `tests/_download-task-wait.mjs` 的 `reach`（按任务实际状态等待，上限 10 s，超时报实测行）。helper 本身未改。

| 文件 | 原等待 | 现等待 |
|---|---|---|
| `tests/unit/download/720-file-read-error-retry.test.js` | 500 轮 ×2 | `reach` failed、completed |
| `tests/unit/download/720-reject-release-retry.test.js` | 800 轮 ×2 | `reach` failed、completed |
| `tests/integration/download/728-keyless-version-queue.test.js` | 800 轮 ×1（等两任务） | `reach` completed ×2 |

- 原业务断言全部保留，三处的 `retry`／`schedule.flush` 步骤未动。
- 728 原来不检查等待结果；现在超时会直接在 `reach` 处报出任务状态。
- 读码核对：`download/runner.js:96-123` 中，写终态、排入重试、释放执行槽、`onWritten` 在同一同步段内完成。因此观察到 `failed` 后立即断言 `schedule.size === 1` 成立。
- 同类范围：只核查并改了派单点名的三个文件。`tests/**` 其他固定次数等待**未检索**（检索工具不可用），不能声明同类已扫清。

## 3. 实测与未验证

实测：无。

| 项 | 状态 |
|---|---|
| F01 反例红态、改后绿态 | 未跑 |
| F02 三个文件 | 未跑 |
| 全量 `node --test`、四校验器、归属快照 | 未跑 |
| 单文件 20 KB | 未实测；本单改动文件读码看都远小于上限 |

待验证命令：

```powershell
node --test tests/integration/settings/515-name-priority-notice.test.mjs tests/integration/settings/515-save-takes-effect.test.mjs tests/integration/settings/515-priority-transaction.test.mjs tests/integration/settings/515-legacy-source-keys.test.mjs tests/integration/settings/84-preference-package-http.test.mjs tests/unit/download/720-file-read-error-retry.test.js tests/unit/download/720-reject-release-retry.test.js tests/integration/download/728-keyless-version-queue.test.js
node --test --test-concurrency=2
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
```

红态反证：把 `identity/names.js` 的 `if (repo.currentName(id) !== before) renamed += 1;` 临时改回 `renamed += 1;`，新用例应在第一个“期望 0”处失败；改后还原。

待检索：固定次数的 `tick` 等待（如 `for (let i = 0; i < N … await tick()`）在 `tests/**` 的其余出现处。

WARNING（存量，沿 `baseline-w3.md` §6，本单未改）：通知在事务内、COMMIT 之前发出；偏好包应用把来源排序放在最后写，仅提交本身失败时会多发一次重取提示。

## 4. 最高要求 2–5 自证（读码，未经运行）

| 项 | 自评 |
|---|---|
| 2 模块化 | 只用仓储既有导出面 `currentName`／`setCurrentName`；无新依赖、无 `extends`、无模块级可变状态。三个用例复用共享等待。 |
| 3 禁补丁套补丁 | 在改名计数的原处修根因，两个入口共用；通知侧不加过滤。删掉本地等待实现，没有放大轮数或叠加兜底。 |
| 4 不给不存在的东西加判定 | 前后比较对应真实可达的同名跨来源情形；无新公开面、无回退分支。 |
| 5 修改空间 | “是否改名”只由持久化结果决定，仓储改名规则变化时计数自动跟随；等待上限与失败信息只在一处。 |

功能完整（第 1 项）：缺运行证据，**不成立**。

未提交，未接生产，未用真实凭据。
