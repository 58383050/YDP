# R275 派单与完成事件

## 结构化派单

新任务使用 JSON manifest。推荐字段如下。

```json
{
  "taskType": "astra-remediation",
  "model": "codex/gpt-6.3-astra",
  "mode": "consuming",
  "batch": ["B03"],
  "seq": ["1098"],
  "mutate": ["src/server/identity/**", "tests/integration/identity/**"],
  "readOnly": false,
  "allowTests": true,
  "allowProductCode": true,
  "allowBuild": false,
  "allowProduction": false,
  "validationLayer": "l1",
  "releaseCandidate": false,
  "reportPath": "artifacts/B03/current/astra-report.md"
}
```

运行 `node tools/check-workflow-manifest.mjs <manifest.json>` 检查字段、模型权限、范围和验证层。自然语言派单可以作为上下文，结构化 manifest 才是权限和范围的机器门禁。

## 权限边界

| taskType | 默认模型 | 可修改产品代码 | 可修改测试 |
| --- | --- | ---: | ---: |
| `group-facts` | `group/group` | 否 | 否 |
| `group-tests` | `group/group` | 否 | 是 |
| `group-gate` | `group/group` | 否 | 否 |
| `main-control` | `main-control` | 否 | 否 |
| `astra-analysis` | `codex/gpt-6.3-astra` | 否 | 是 |
| `astra-remediation` | `codex/gpt-6.3-astra` | 是 | 是 |

Group 不做复杂根因判断。Astra 不得在未授权时扩大 `mutate`。生产操作必须同时满足用户授权、`releaseCandidate=true` 和 L3 门禁要求。本轮文档重构不允许任何生产操作。

所有 `codex exec` 创建必须显式传入 `-c model_provider=magpie`。因当前 CLI 版本（`v0.178.0-alpha.5`）会将 `session_meta.model_provider` 落盘为 `openai`，后续 `resume` 续接统一显式传入 `-c model_provider=openai`（仍需确认模型与权限参数一致）。

## 完成事件

每个后台任务必须在同一个外层命令中完成以下步骤。

1. 捕获父线程、外层会话、子会话、PID、创建时间和独立日志路径。
2. 执行任务并保存真实退出码。
3. 核对报告已经存在且非空。
4. 发送一次性完成唤醒并保存唤醒退出码和回执。
5. 由主控核对交付和报告，再决定是否进入下一步。

禁止定时轮询任务状态、日志或 heartbeat。禁止只执行 `codex.exe exec` 后结束。退出码为 0 但报告缺失时，任务仍然不算完成。

## 报告最小格式

```text
任务目标
实际范围
实际命令和退出码
事实结果
变更文件
测试和负例
未解决、缺测和 WARNING
下一步
```

Group 报告以事实为主。Astra 报告还要说明根因、关键位置、测试入口和验证边界。主控报告只汇总裁决、状态和证据链接，不复制完整日志。
