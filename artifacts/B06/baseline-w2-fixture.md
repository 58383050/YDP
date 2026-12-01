# B06 基线 W2 续：任务状态等待收为一处

`BATCH=B06` ｜ `SEQ=720,721` ｜ 执行席 Sonnet 5.5

**状态：合并已改完，运行验证仍未做（`uv_spawn`）。本报告不能作为绿态证据，W2 不能据此收口。**

## 1. 改动

接 `artifacts/B06/baseline-w2.md` §4 第 5 项（`reach` 两处重复）。

| 文件 | 改动 |
| --- | --- |
| `tests/_download-task-wait.mjs`（新增） | `:6-18` 唯一的 `reach(repo, taskId, status)`。函数体、10 ms 间隔、10 s 上限、诊断消息与合并前一致。 |
| `tests/integration/download/721-keyless-version-local-complete.test.js` | 删本地 `reach` 和 `delay` 导入，`:9` 导入共享件；调用点两处不变。 |
| `tests/unit/download/720-obtained-size-admission.test.js` | 删本地 `reach` 和 `delay` 导入，`:8` 导入共享件；调用点四处不变。 |

- 等待目标不变：721 两次 `completed`；720 依次为 `failed`、`completed`（重试后）、`failed`、`completed`。
- 业务断言、`f.schedule.flush()` 重试驱动、字节与归属检查均未动。
- 超时或停在非目标状态时，消息仍含任务号、已等毫秒、`status`、`attempts`、`last_error`。
- 放在 `tests/` 根下，因为单元与集成两侧都要用。文件名不匹配 `package.json` 的 `*.test.js` 发现规则。
- 本报告取代 `baseline-w2.md` §2 中的行号和 §4 第 5 项；原报告按“证据只增不改”未动。

## 2. 命令与结果

本轮实际尝试：

| 命令 | 结果 |
| --- | --- |
| `node --version && git status --short`（Bash） | `EUNKNOWN: unknown error, uv_spawn` |
| `node --test tests/integration/download/721-keyless-version-local-complete.test.js tests/unit/download/720-obtained-size-admission.test.js`（PowerShell） | `EUNKNOWN: unknown error, uv_spawn` |

**没有任何通过或失败数字。** 只做了回读静态核对：两处相对导入路径指向新夹具，两份用例内无本地 `reach`／`delay` 残留。

**未执行**：两文件单跑、下载域回归、全量 `node --test`、单文件体积机检、四校验器、派单校验（含新路径能否过 `MUTATE` 归属判定）、归属快照、`git status`／diff。

**待跑**（仓库根目录；单跑两条建议各三轮）：

```powershell
node --test tests/integration/download/721-keyless-version-local-complete.test.js
node --test tests/unit/download/720-obtained-size-admission.test.js
node --test "tests/unit/download/**/*.test.js" "tests/integration/download/**/*.test.js"
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
```

## 3. 最高要求 2–5 自证

以下依据是读码，机检未跑。

- **2 模块化**：两份用例单向依赖共享件的导出函数；共享件只经 `repo.getTask` 读状态，不碰内部字段以外的实现。单一问题是“等任务到指定状态”，移走它则全部输出一起失效。无 `extends`、无模块级可变状态；体积远小于 20 KB（目测）。
- **3 禁止补丁套补丁**：两份本地实现已删，只剩一个；没有包装层或转发别名。
- **4 禁止无谓判定**：只导出一个有两个调用方的函数；间隔和上限未做成无人使用的参数。个别原业务断言与 `reach` 的状态判定重合，按“保留业务断言”保留。
- **5 修改空间**：本单两份用例的等待逻辑现在只有一处，改间隔、上限或诊断只改一个文件。**范围限定**：因 `Grep`／`Glob` 不可用，未核实仓内其他目录是否有同类固定轮数等待或现成的状态等待函数，不能声称全仓唯一。

未提交，未接生产。
