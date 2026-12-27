# Astra 最后 2 项 E2E 收尾报告

- 批次：B03 / circle-y123-20261218
- 日期：2026-12-21
- 状态：完成本轮指定修复与验证，未发布
- 变更文件：`src/web/artist-panel/ArtistPanel.vue`

## 完成

### 654 / R-22

`ArtistPanel.saveSelection()` 的成功独占勾选分支现在先调用现有的 `bumpSelectionRevision()`，再调用现有的 `applySoloSelection()`。这样由 `WaterfallPage` 已有的 `selectionRevision` watcher 进入唯一的 `refreshChannel.rebuildFromTop()` 链路，并发送不带 `anchorWorkId` 的 `/api/waterfall/refresh` 请求。没有新增状态源、旁路刷新或重复实现。

### 274 / E09

本轮没有修改 dashboard 滚动实现。最终隔离重跑中，`task-scroll.spec.js` 全部通过，包含 274/E09 的 1px 上滑、页签切换、位置恢复和可见性刷新路径。该失败在本轮隔离结果中未复现，代码保持现有共享 `scroll-visibility` 与 dashboard scroll hub 实现。

## 验证结果

### 直接消费方 Node 测试

命令

```text
node --test --test-concurrency=1 tests/unit/web/688-refresh-body.test.js tests/unit/web/688-completion-refresh-race.test.js tests/unit/web/panel-selection.test.js tests/unit/web/scroll-visibility.test.js
```

结果：24/24 通过，0 失败，退出码 0。

### 隔离构建和指定 E2E

证据：`artifacts/B03/circle-y123-20261218/astra-final-l3-last2-e2e/20261221-040649/e2e-green/evidence/`

- 隔离构建：792 modules，退出码 0
- `tests/e2e/dashboard/task-scroll.spec.js`
- `tests/e2e/waterfall/654-selection-rebuild-top.spec.js`
- Playwright：23 expected，23 通过，0 失败，0 skipped，0 flaky，退出码 0
- 隔离副本：`D:\tmp\r275-e2e-AUA2uc`

### L0

证据：`artifacts/B03/circle-y123-20261218/astra-final-l3-last2-e2e/20261221-040805/l0/evidence/`

- `git diff --check`：退出码 0
- `git diff --cached --check`：退出码 0
- 20KB 文件大小检查：7 个指定路径通过
- `verify-readers`：退出码 0
- L0：通过

## 范围与保护项

- 未运行全仓 L3
- 未提交、未推送
- 未启动或重启生产服务
- 未修改 `.data/r275.db`
- 未批量暂存、清理或覆盖并行工作

## WARNING / 未验收 / 待裁决

- 构建日志仍有既有的 chunk size warning 和重复弃用 warning，构建退出码为 0，本轮未调整阈值或绕过检查。
- 本报告只覆盖用户指定的隔离构建、两份 E2E、直接消费方和 L0。全仓 L3、发布流程和人工桌面验收仍属于未验收范围。
- dashboard 失败在本轮最终隔离执行中未复现，因此没有为它增加产品代码改动。该判断以最终 23/23 通过证据为依据。
