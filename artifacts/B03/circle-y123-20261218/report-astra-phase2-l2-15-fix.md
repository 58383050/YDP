# 第二阶段 L2 15 项稳定失败收尾报告

日期：2026-12-20

## 结论

第二阶段 L2 门禁列出的 15 项稳定失败已收尾。9 项产品行为断言通过定向修复，6 项 `AGENTS.md` 工具契约失败通过工具兼容与当前契约同步修复。未修改 9 项产品断言，未执行全仓门禁，未提交或推送，未启动或重启生产服务，未修改 `.data/r275.db`。

`tests/integration/identity/1098-yande-corroboration.test.mjs` 的全量挂起路径已做单文件 120 秒限时复测。10/10 通过，耗时约 24.5 秒，进程正常退出。当前证据未复现未关闭句柄、定时器、重试循环或阻塞等待，因此本项以事实复测收尾，没有添加无调用方的超时补丁。

## 修改清单

### 产品实现

- `src/server/identity/identify.js`
  - 无显式 `selection` 的弱证据候选全部进入人工确认队列，不再把第一候选误导入为人工绑定。
  - 显式选择只处理被选候选，其他合作署名保持展示态，社团不会被旁路写入个人候选或个人账号。
  - 强证据无显式选择仍沿用自动关联路径。

- `src/server/identity/names.js`
  - 恢复 P/D 账号写入时的标准名保护规则，保留人工当前名。
  - 保留 D 来源在确实没有 Y 来源且当前名仍属于来源候选时的重算。
  - 归档画师名和悬停曾用名不再被一次 D 账号写入错误覆盖。

### 工具契约

- `tools/lib/highest.mjs`
  - 现行头从精简后的 `AGENTS.md` 五条编号要求动态识别。
  - 历史头仍读取指定归档文件并校验固定 SHA256，未放宽历史复验边界。

- `tests/tools/highest-history.test.mjs`
  - 将现行头回归契约同步为当前五条精简要求。历史复验仍保持 11 行旧头断言。

- `artifacts/B03/circle-y123-20261218/dispatch-group-agents-validator-alignment.md`
  - 同步该工具维护派单的现行头，使当前派单使用五条要求。该文件原本是未跟踪并行材料，本轮只更新其头部契约，未清理其他内容。

## 根因对应

| 失败组 | 根因 | 结果 |
| --- | --- | --- |
| 835 主页作品终点、多候选、紧凑前缀、通用 profile | 弱证据无选择路径误走首候选人工导入，返回 `queued=false` 或仅部分入队 | 全部通过 |
| 835 合作作品两项 | 同一误导入路径使首位个人作者自动写入账号或先建个人候选，且显式社团选择仍处理未选个人候选 | 全部通过，社团保持独立 |
| B03-R1 seq88 | 弱证据无选择时没有进入待确认队列 | 通过，确认前无 account |
| 1046 待归档画师名 | P/D 写入后无条件重算标准名，覆盖人工当前名 | 通过，返回人工当前名 |
| B03 rename timeline | 同一标准名无条件重算导致新名被错误转为 former | 通过，保留旧名为 former |
| `highest` 6 项 | `tools/lib/highest.mjs` 仍硬编码已删除的旧尾标记，和精简后的现行 `AGENTS.md` 不一致 | 工具测试 18/18 通过，历史指纹复验保留 |
| 1098 wrong owner 挂起 | 指定单文件复测未复现，所有 10 个子测试正常结束 | 记录事实，不添加猜测性修复 |

## 自测结果

### 产品定向测试

命令为

```text
node --test --test-concurrency=1 tests/integration/b12/835-homepage-work-endpoint.test.mjs tests/integration/identity/835-link-first-author.test.mjs tests/integration/identity/b03-r1-seq88.test.js tests/integration/notifications/1046-binding-candidate-view.test.js tests/unit/b03/26-rename-timeline.test.mjs tests/unit/b12/835-compact-prefix-inputs.test.mjs tests/unit/b12/835-homepage-evidence.test.mjs tests/unit/b12/835-multi-candidate.test.mjs
```

结果为 30 tests，30 passed，0 failed。

### 工具定向测试

命令为

```text
node --test --test-concurrency=1 tests/tools/approval-record.test.mjs tests/tools/highest-history.test.mjs
```

结果为 18 tests，18 passed，0 failed。

### 挂起复测

命令为

```text
node --test --test-concurrency=1 --test-timeout=120000 tests/integration/identity/1098-yande-corroboration.test.mjs
```

结果为 10 tests，10 passed，0 failed，进程退出码 0。

### L0

命令为

```text
node tools/validate.mjs l0 --evidence artifacts/B03/circle-y123-20261218/phase2-l2-15-fix-20261220/l0 --path src/server/identity/identify.js --path src/server/identity/names.js --path tools/lib/highest.mjs --path tests/tools/highest-history.test.mjs --path artifacts/B03/circle-y123-20261218/dispatch-group-agents-validator-alignment.md
```

结果为 PASS L0，包含 `git-diff-check`、`git-diff-cached-check`、代码体积、B03 批次表和 reader 校验。证据目录为

`artifacts/B03/circle-y123-20261218/phase2-l2-15-fix-20261220/l0/`

## 未完成与边界

- 未运行全仓 Node 门禁，因此不宣称全阶段 L2 或发布通过。
- 工作树仍有其他并行批次的已修改和未跟踪内容，本轮未批量暂存、清理、覆盖或提交。
- 当前维护台账中原先记录的其他阶段缺口未在本轮改动。
