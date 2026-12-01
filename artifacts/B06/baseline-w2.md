# B06 基线 W2：下载测试过早读取异步结果

`BATCH=B06` ｜ `SEQ=720,721` ｜ 执行席 Sonnet 5.5

**状态：两份用例已改，运行验证未做（本会话无法派生进程，见 §3）。本报告不能作为绿态证据，不构成 W2 完成。**

## 1. 根因与义务

- 对照依据：`artifacts/B10/review/project-baseline-w1-r1.md` §「W2 与 W3 隔离取证」。以下数字是审核席实测，本席未复跑：单跑原样 721 为 0 pass / 1 fail，720 为 0 pass / 3 fail；有界等待对照三轮合计 12 pass / 0 fail。
- 根因（本席读码一致）：原 `until` 只转固定轮数的 `setImmediate`（721 为 800 次，720 为 500 次），返回值无人检查。真实准入 `size-admission.js:24-27` 要做完整解码，耗时与轮数无关。预算用尽后用例读到中间态，`t.after` 随即关库。
- 义务：720＝实得尺寸准入与错误规格重试（审核报告记为 GM-089）；721＝换版归属、旧字节保留、预览当前版（同报告记为 GM-141）。本席未回原件 JSON 逐字复核这两条。

## 2. 改法

只改两份用例，生产代码和两份 `_fixture.js` 未动。

- `until` 换成 `reach(repo, taskId, status)`：每 10 ms 读一次真实任务行，上限 10 s（与审核席对照参数相同）。未到目标状态即断言失败，消息带任务号、已等毫秒、`status`、`attempts`、`last_error`。
  - `tests/integration/download/721-keyless-version-local-complete.test.js:19-31`，调用点 `:78`、`:94`。
  - `tests/unit/download/720-obtained-size-admission.test.js:12-24`，调用点 `:44`、`:53`、`:65`、`:80`。
- 两处不再使用的 `tick` 导入已删。
- 720 原来两处“等到非 `running`”改为“等到 `failed`”。
- 原业务断言一条未删未改：失败状态、`attempts`、重试排队数、错误规格不落盘、重试后完成、原字节与大小、版本归属、`local_complete` 反断言、预览当前版字节。重试仍由 `f.schedule.flush()` 驱动。
- 取舍：任务落到非目标终态时，`reach` 要等满 10 s 才失败。

**同仓等待夹具复用情况**：读过的 `tests/unit/download/_fixture.js` 与 `tests/integration/download/_fixture.js` 只导出 `tick`（即本次根因所用原语），内部的 `settleQueue`／`drainScheduled` 未导出且只管调度队列。**其他目录是否已有可复用的状态等待函数，未查到结论**：全仓搜索因 `uv_spawn` 失败。审核时需补查；若有，应改为复用。

## 3. 运行记录

全部进程类调用均返回 `EUNKNOWN: unknown error, uv_spawn`，开工时与改完后都重试过：

| 工具 | 尝试内容 | 结果 |
| --- | --- | --- |
| `Bash` | 读基线报告、`node --version`、单跑 721、两文件合跑 | `uv_spawn` |
| `PowerShell` | `git status`、`node --version`、列目录、单跑 720 | `uv_spawn` |
| `Glob` / `Grep` | 列下载测试、搜等待夹具 | `uv_spawn` |
| `Monitor` | `node --version` | `uv_spawn` |

`Read`／`Edit`／`Write` 正常。

**未执行**：721 单跑、720 单跑、下载域相关回归、全量 `node --test`、单文件体积机检、四校验器、派单校验、`git status`／diff 核对。改后两文件只做过回读静态核对（无残留 `until`／`tick` 引用，新导入 `node:timers/promises` 在位）。

**待跑命令**（仓库根目录）：

```powershell
node --test tests/integration/download/721-keyless-version-local-complete.test.js
node --test tests/unit/download/720-obtained-size-admission.test.js
node --test "tests/unit/download/**/*.test.js" "tests/integration/download/**/*.test.js"
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
```

单跑建议各重复三轮：审核席实测 721 的失败随运行时序变化，一次通过不足以说明已修。

## 4. 最高要求 2–5 自证

- **2 模块化**：改动限于两份测试。只经仓储公开的 `getTask` 读状态；无新增导出、深引用、`extends`、模块级可变状态。两文件远小于 20 KB（按行数目测，机检未跑）。
- **3 禁止补丁套补丁**：原 `until` 直接替换，没有在旧等待外再套一层，也没有改夹具或生产代码做旁路。
- **4 禁止无谓判定**：`reach` 的断言对应实测复现过的过早读取。个别原断言紧跟 `reach` 后与其状态判定重合（如 720 的 `status === 'failed'`），按“保持原业务断言”的要求保留。
- **5 修改空间**：**有一处未做到**。`reach` 在两份文件里各写了一份，同一事实两处表示。合并需要写共享夹具，超出本单 `MUTATE`。建议扩 `MUTATE` 后移到一处，或改用查到的现成夹具。

未提交，未接生产，未使用凭据。
