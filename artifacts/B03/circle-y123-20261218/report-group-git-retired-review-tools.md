# Group 报告：旧审核工具 Git 清账

日期：2026-12-19
性质：实际执行席交付；未改产品、测试、配置、AGENTS、台账、矩阵或共享构建物；未运行废弃工具、完整测试、生产服务或构建；未暂存、提交、推送。
基线：`main` HEAD `d3ab260`，相对 `origin/main` ahead 1。工作树已有大量并行改动，本轮只处理获准 6 路径与本报告/证据。
派单：`artifacts/B03/circle-y123-20261218/dispatch-group-git-retired-review-tools.md`
授权：`artifacts/B03/circle-y123-20261218/approval-git-retired-review-tools.md`（`BATCH=B03`、`SEQ=473`）

## 1. 结论

6 个旧入口均已证明为废除流程工具，未发现当前实际消费方。5 个普通历史工具已按原相对路径复制到 `D:\r275-history-archive-20261219`，逐个核对复制前后 SHA-256 相同后移除工作树源文件；潜在含凭据的 `tools/dispatch-agent.cjs` 已同盘移动到 `D:\r275-private-history-20261219`，未读取内容、未计算哈希、未复制内容，目标 ACL 已限制为当前用户、SYSTEM、Administrators。

Git 工作树当前只表现为 6 个未暂存删除；Git 索引和既存历史未被改写。`tools/lib/check-report.mjs` 在 6 路径退出后已无当前工作树引用，登记为后续单独裁决的候选，不在本轮删除。

## 2. 六路径调用面

| 路径 | 原用途 | 当前实际消费方 | 处理 |
|---|---|---|---|
| `tools/build-review-checklist.mjs` | 生成旧双席审核清单 | 无；仅有自用命令、已删工具错误文本、`lib/obligations.mjs` 注释、`HANDOFF.md` 和 `artifacts/` 历史引用 | 归档并移除源 |
| `tools/check-checklist.mjs` | 旧清单/报告结构机检 | 无；仅有自用命令、已删 gate 注释、`lib/check-report.mjs` 注释、`HANDOFF.md` 和 `artifacts/` 历史引用 | 归档并移除源 |
| `tools/check-contract.mjs` | 旧契约 JSON 结构机检 | 无；仅有自用命令、`HANDOFF.md` 和 `artifacts/` 历史引用 | 归档并移除源 |
| `tools/check-review-gate.mjs` | 旧双席同轮 PASS 解锁闸 | 无；仅有自用命令、`lib/check-report.mjs` 注释、`HANDOFF.md` 和 `artifacts/` 历史引用 | 归档并移除源 |
| `tools/dispatch-agent.cjs` | 旧 agent 派单入口，历史盘点标记为潜在含凭据 | 无；tracked 引用仅文件自身 | 私有同盘移动，不读/不哈希/不复制 |
| `tools/mk-review-dispatch.mjs` | 生成旧一审/二审派单对 | 无；仅有自用命令、`lib/highest.mjs` 注释、`HANDOFF.md` 和 `artifacts/` 历史引用 | 归档并移除源 |

逐工具 tracked 引用文件数分别为 47／30／12／4／1／6；其中 `artifacts/` 历史文件分别为 42／26／10／1／0／3，`HANDOFF.md` 各 1（`dispatch-agent.cjs` 为 0），其余为自身或已删工具间的注释/错误提示。`package.json`、`tests/`、`src/`、`docs/`、Git hooks 对 6 路径均无引用。

移动前额外检查：没有任何 `node`/`codex` 存活进程命令行包含 6 路径；6 路径均未被暂存。

## 3. 归档与私有保管

普通归档根：`D:\r275-history-archive-20261219`，保持 `tools/<原文件名>`：

| 路径 | 字节 | SHA-256 复制前后一致 | 源文件 |
|---|---:|---|---|
| `tools/build-review-checklist.mjs` | 14929 | 是 | 已移除 |
| `tools/check-checklist.mjs` | 1839 | 是 | 已移除 |
| `tools/check-contract.mjs` | 9803 | 是 | 已移除 |
| `tools/check-review-gate.mjs` | 4645 | 是 | 已移除 |
| `tools/mk-review-dispatch.mjs` | 13115 | 是 | 已移除 |

逐文件 SHA 在 `git-retired-review-tools/archive-sha256.csv`。移动后重新核验 5 个归档文件存在且 SHA 与记录相同、5 个工作树源文件均不存在。

私有机密入口：

- 源：`tools/dispatch-agent.cjs`
- 目标：`D:\r275-private-history-20261219\tools\dispatch-agent.cjs`
- 同盘移动：是；目标存在、源不存在；普通历史归档根下不存在该文件副本
- 内容处理：未读取、未计算哈希、未复制
- ACL：访问规则保护开启；仅 `NT AUTHORITY\SYSTEM`、`BUILTIN\Administrators`、当前用户 `LAPTOP-1D4DKA43\24964` 为 FullControl，均为非继承规则

只读元数据见 `git-retired-review-tools/private-dispatch-agent-metadata.txt`。

## 4. Git 清账边界

当前定向状态为 6 个未暂存工作树删除，暂存目标数 0。5 个普通工具最后变更提交为 `d4a15e9`，`dispatch-agent.cjs` 为 `7b0c4d4`；这些路径仍存在于既有 Git 历史与当前索引中。本轮没有改历史、没有提交删除、没有推送。

因此可确认：**工作树已退出 6 路径，但 Git 历史痕迹仍在**。历史重写、仓库历史中的凭据处置或后续发布动作必须按用户单独裁决执行。潜在凭据文件未被加入任何新的 Git 暂存或提交。

## 5. 共享依赖与候选

保留并保护：

- `tools/check-dispatch.mjs` 继续依赖 `tools/lib/highest.mjs`、`tools/lib/scope.mjs`、`tools/lib/approval-record.mjs`；本轮未改。
- `tools/lib/obligations.mjs` 仍被 `tools/export-seq-obligations.mjs` 使用，`PLAYBOOK.md` 也保留该生成器入口；不在本轮候选删除范围。
- 新 L0–L3 入口 `tools/validate.mjs`、`tools/lib/validation-plan.mjs`、`tools/lib/validation-runner.mjs` 未改，定向测试通过。

后续候选（未删除）：

- `tools/lib/check-report.mjs`：6 路径退出后，当前 `tools/`、`tests/`、`src/` 无实际引用；只剩自身历史说明/`artifacts/` 与 `HANDOFF.md` 历史材料。需要另一次授权与调用面复核。

## 6. 可运行验证

| 检查 | 实际结果 | 证据 |
|---|---|---|
| 移除前 L0（6 路径） | PASS；`git-diff-check`、`git-diff-cached-check` PASS；`checked=6 limit=20000`；退出 0 | `l0-before-removal/`、`l0-before-removal-console.log` |
| 移除后受保护入口 L0 | PASS；6 个当前共享入口/验证器文件检查通过；`checked=6 limit=20000`；退出 0 | `l0-after-removal-protected/`、`l0-after-removal-protected-console.log` |
| 现行派单校验 | PASS；五项 11 行；范围 `BATCH=B03 SEQ=473 MUTATE=8`；改法词 0；退出 0 | `check-dispatch-strict.log` |
| 当前共享依赖定向测试 | 6 个测试文件：72 tests／72 pass／0 fail／0 skipped；`duration_ms=50578.5027`；退出 0 | `targeted-tests.log` |
| 当前消费面复搜 | `package.json`、`tests/`、`src/`、`docs/`、`.git/hooks` 无 6 路径引用；存活 node/codex 进程无匹配 | `consumer-reference-audit.txt`、`post-removal-verification.txt` |

定向测试文件：`approval-record.test.mjs`、`highest-history.test.mjs`、`scope-gate.test.mjs`、`scope-multibatch.test.mjs`、`validation-plan.test.mjs`、`validation-runner.test.mjs`。本轮没有把该子集冒充完整测试门禁。

## 7. 五项判据核查

1. **功能完整**：6 个获准路径逐一核调用面、分类、处置、归档/私有移动和实际输出；未遗漏授权路径，未把历史引用误当有效消费方。
2. **模块化**：未新增代码、依赖、继承或状态；移除了旧流程入口，保护 `check-dispatch`、`highest`、`obligations`、`scope` 和新验证入口。移除前 6 文件均低于 20 KB。
3. **禁止补丁套补丁**：没有增加旁路、兼容层或新权威实现；旧入口直接退出工作树，历史材料按用途分置。
4. **禁止给不存在的东西加判定**：没有新增无调用方公开面、回退分支或重复不变量校验。
5. **修改空间**：产品/测试/配置零改动，清账面限于授权工具；仅留下已登记的 `check-report.mjs` 后续候选和共享库中的历史注释，未越权顺手删除。

## 8. 未执行与边界

- 未运行任一废弃工具；未执行完整 Node/Playwright 测试、构建或生产服务。
- 未执行 L1-L3 阶段门禁；本报告只提交执行席的 L0、调用面和定向回归事实。
- `dispatch-agent.cjs` 因任务明确要求未进行内容读取与哈希，未分析其内部依赖；外部工作树调用面为 0。
- `artifacts/` 历史副本与 `HANDOFF.md` 仍可按文字检索到旧工具名，它们是历史证据，不是当前可执行消费方。
- 外部归档目录不进入 Git；仓库内证据仅保存处理结果、普通文件 SHA、私有文件元数据和命令输出。
