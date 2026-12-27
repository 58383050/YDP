# Astra 最后 2 项刷新冲突收尾报告

- 批次：B03 / circle-y123-20261218
- 日期：2026-12-21
- 状态：本轮指定修复与验证完成，未发布
- 变更文件：`src/web/artist-panel/ArtistPanel.vue`

## 根因与修复

上一轮为成功独占勾选无条件调用 `bumpSelectionRevision()`。独占查看会先通过 `scopeKey` 变化触发一次无锚 `/api/waterfall`，顶部场景再递增 revision 会重复发 `/api/waterfall/refresh`，违反 1046 和 selection 的单次请求契约。

本轮保留现有唯一刷新链路，并将成功独占勾选的 revision 递增限定为 `window.scrollY > 0`。用户已经向下滚动时仍触发 `WaterfallPage` 的 `rebuildFromTop()`，满足 654/R-22 回顶刷新。顶部场景只使用 scope 变化产生的 `/api/waterfall`，不再追加 refresh。没有新增状态源、旁路接口或测试替代。

## 三份直接消费方 E2E

证据：`artifacts/B03/circle-y123-20261218/astra-final-l3-last2-refresh/20261221-045029/e2e-green/evidence/`

同一次隔离运行同时执行：

- `tests/e2e/waterfall/654-selection-rebuild-top.spec.js`
- `tests/e2e/artist-panel/1046-live-identity.spec.js`
- `tests/e2e/artist-panel/selection.spec.js`

结果：23 expected，23 通过，0 失败，0 skipped，0 flaky，退出码 0。

隔离构建同次通过，792 modules，退出码 0。隔离副本为 `D:\tmp\r275-e2e-AD9A9w`。

## 直接消费方 Node 测试

命令

```text
node --test --test-concurrency=1 tests/unit/web/688-refresh-body.test.js tests/unit/web/688-completion-refresh-race.test.js tests/unit/web/panel-selection.test.js tests/unit/web/scroll-visibility.test.js
```

结果：24/24 通过，0 失败，退出码 0。

## L0

证据：`artifacts/B03/circle-y123-20261218/astra-final-l3-last2-refresh/20261221-045143/l0/evidence/`

- `git diff --check`：退出码 0
- `git diff --cached --check`：退出码 0
- 20KB 文件大小检查：3 个指定路径通过
- `verify-readers`：退出码 0
- L0：通过

## 保护项

- 未运行全仓 L3
- 未提交、未推送
- 未启动或重启生产服务
- 未修改 `.data/r275.db`
- 未批量暂存、清理或覆盖并行工作

## WARNING / 未验收 / 待裁决

- 构建仍有既有 Sass 弃用和 chunk 超过 500 kB warning，构建退出码为 0，本轮未调高阈值或绕过检查。
- 本报告覆盖指定三份 E2E、直接消费方 Node、隔离构建和 L0。全仓 L3、人工桌面验收与生产发布仍未验收。
