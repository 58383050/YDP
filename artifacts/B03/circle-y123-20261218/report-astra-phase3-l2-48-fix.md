# R275 第三阶段 L2 48 项失败整改报告

- 项目批次：B03 / circle-y123-20261218
- 席位：Astra `codex/gpt-6.3-astra`
- 日期：2026-12-20
- 依据：`report-group-phase3-l2-gate.md`、第三阶段唯一台账、`docs/change-impact-rules.md`
- 结论：本轮列出的 48 项失败已完成一次性归因和整改。受影响直接消费方最终 160/160 通过。
- 范围边界：未运行全仓 L2，未提交或推送，未启动或重启生产服务，未修改 `.data/r275.db`。

## 1. 48 项一次性归因

### 下载、封面、原图和恢复

1. `closing29/1098-f01-instance-download-chain` 正式下载准入失败。归因是实例 URL、命名和目标路径在正式消费链的闭包问题，复测已通过。
2. `cover/1098-y-cover-original-body-timeout` 正文超时被归类为 connection。归因是 httpStream 的外部 AbortSignal 和错误映射未闭合，已修复并通过。
3. `closing29/1098-f01-instance-download-chain` 父用例由其子用例失败计入。随第 1、2 项闭合。
4. `download/1066-pixiv-unknown-size` 测试注入 fetch 时收到 Invalid URL。归因是自定义 fetch 与原生 dispatcher 分支调用形态不一致，已修复并通过。
5. `image/77-static-avif-chain` 仍断言 1700x770 固定门槛。与 03-03 合法小尺寸原图裁决冲突，已更新为静态小尺寸成功，同时保留动态 AVIF 拒绝。
6. `restore/801-pending-terminal-no-retry` 将合法小尺寸期待为失败。与 03-03 冲突，已更新为完成并保留截断原图失败重试。
7. 同一 `restore/801` 的并发用例仍将合法小尺寸期待为拒绝。与 03-03 冲突，已更新为成功，截断 PNG 负例仍保持拒绝。
8. `unit/download/708-download-boundaries` 仍期待执行器没有 `stop`。与 03-02 单任务停止裁决冲突，已更新为消费 `start/stop/wake`。
9. `unit/download/739-session-history` 仍期待没有停止路由。与 03-02 冲突，已加入 `POST /api/download/stop` 预期。

### 命名、目录、历史图片和重试

10. `b12/946-startup-autorename` 同名目录第二次运行仍报告改名。归因是同目录无实际移动时返回 `renamed: true`，已修复为幂等返回。
11. `identity/25-folder-discovery` 画师本地名和 Y 标签顺序错误。归因是必保留画师被强制放在末尾，已改为参与统一 Ordinal 排序。
12. `identity/25-profile-index` 多词画师重复改名不收敛。已改为对已有画师标签生成规范名并比较，重复扫描返回无变化。
13. `library/640-startup-library-scan` 三个已规范目录仍报告改名。归因是同目录无操作被误报，已修复并通过。
14. 同一 `library/640` 的后续已验证目录用例同样属于无操作误报，已修复并通过。
15. `library/renamer-core` 后台重试回调重复登记。已将登记权收归单一改名入口。
16. `library/renamer-removal` 删除画师后的重试清理重复或滞留。已修复画师级清理和一次性登记。
17. `library/renamer-rollback-terminal` 失败终态后台回调重复排队。已修复并保持失败原因和 pending 一致。
18. 同一文件的回滚恢复用例属于重复排队的同一根因，已修复并通过。
19. 同一文件的失败终态责任用例属于重复排队的同一根因，已修复并通过。
20. 同一文件的直接重试用例属于重复排队的同一根因，已修复并通过。
21. `library/renamer-rollback-undo` 回滚后后台重试破坏库盘一致。已在批内失败回滚时清除 pending，复测通过。
22. `b12/832-production-retry-consistency` 出现 free-target 和旧目录消失。归因同为批内回滚后残留后台重试，已修复并通过。
23. `b12/946-r19-closures` YID-only 归属缺失写入用例受改名重试残留影响，修复后通过。
24. `identity/562-gallery-names` 统一命名排序用例受必保留画师位置逻辑影响，已修复并通过。
25. 同一文件的长标签用例曾因画师被截掉失败。已按 UTF-8 预算保留画师和扩展名，复测通过。
26. `library/592-firstparty-name` 的本地名清理用例在统一命名改动后回归，已修复并通过。
27. `platform/works-metadata` 直接消费方未接受历史 gallery 改名所需的 `tagFactsForSource`。这是有实际调用方的新元数据导出，已更新消费契约并通过。

### 平台、来源和设置直接消费方

28. `platform/135-firstparty` 12 个站点的失败最初表现为 null。复测全部通过，归因为门禁快照中的并行工作树基线问题。
29. 同一组的 BLUESKY 直接消费方已复测通过。
30. 同一组的 SKEB 直接消费方已复测通过。
31. 同一组的 MISSKEY 直接消费方已复测通过。
32. 同一组的 PAWOO 直接消费方已复测通过。
33. 同一组的 ARTSTATION 直接消费方已复测通过。
34. 同一组的 DEVIANTART 直接消费方已复测通过。
35. 同一组的 TUMBLR 直接消费方已复测通过。
36. 同一组的 NEWGROUNDS 直接消费方已复测通过。
37. 同一组的 BILIBILI 直接消费方已复测通过。
38. 同一组的 WEIBO 直接消费方已复测通过。
39. 同一组的 LOFTER 直接消费方已复测通过。
40. `platform/88-adapter-work-identity` 原图完整性与身份验收复测通过。
41. `platform/88-instance-real-verification` 真实适配器和原图阶段复测通过。
42. 同一文件的 text/plain 原图负例复测通过。
43. 同一文件的画师端点不可解析负例复测通过。
44. `platform/88-instance-registration` 全阶段 active 和队列顺序复测通过。
45. 同一文件的协议不兼容、认证、缺原图和缺标签负例复测通过。
46. `platform/88-source-routes-http` 实例 HTTP 路由复测通过。
47. `platform/registry-verify` 全阶段验证和 outcome 记录复测通过。
48. `settings/516-verified-source-joins-orders` 来源验证后加入三类排序并重排复测通过。

第 28～48 项未发现第三阶段业务逻辑缺陷，未弱化其有效断言。它们在当前工作树的直接消费方复测中全部通过。

## 2. 产品整改摘要

- 取消固定 1700x770 尺寸门槛，保留解码、静态格式、完整性和 expected 尺寸校验。
- 完成 `yande.re`、`danbooru`、`gelbooru`、`rule34`、`sakugabooru` 正式命名、general 过滤、未知分类保留、Ordinal 排序、下划线本地形态和 UTF-8 240 字节保护。
- 完成旧 gallery hash 文件的站点识别、标签事实读取、图片及 mpkg/bin 配套改名、目录不变迁移、回滚和重复扫描。
- 完成单任务停止接口、AbortSignal 传递、等待/在途/重试停止、临时文件清理和迟到结果丢弃。
- 完成 429 退避、重启恢复、相同内容跳过、主动重下和静态大图流式保护路径的回归闭包。
- 修复改名失败重复排队和批内回滚后残留后台重试。
- 扩展元数据消费契约 `tagFactsForSource`，用于历史 gallery 改名的既有事实读取。

## 3. 最终验证

直接消费方命令：

```
node --test --test-concurrency=1 <report-listed-affected-tests>
```

结果为 160 tests，160 pass，0 fail，0 skipped。

证据日志：

- `artifacts/B03/circle-y123-20261218/phase3-l2-48-fix/direct-consumers-final.log`
- `artifacts/B03/circle-y123-20261218/phase3-l2-48-fix/verify-batch-plan.log`
- `artifacts/B03/circle-y123-20261218/phase3-l2-48-fix/verify-schedule.log`
- `artifacts/B03/circle-y123-20261218/phase3-l2-48-fix/verify-batch-table-B05.log`
- `artifacts/B03/circle-y123-20261218/phase3-l2-48-fix/verify-readers.log`
- `artifacts/B03/circle-y123-20261218/phase3-l2-48-fix/git-diff-check.log`
- `artifacts/B03/circle-y123-20261218/phase3-l2-48-fix/l0.log`
- `artifacts/B03/circle-y123-20261218/phase3-l2-48-fix/validation.json`

结构守卫结果：

- `verify-batch-plan.mjs` PASS V1–V7
- `verify-schedule.mjs` PASS
- `verify-batch-table.mjs B05` PASS
- `verify-readers.mjs` PASS ZERO-READER
- `git diff --check` PASS
- L0 PASS，包含 git diff、cached diff、20KB、reader 和 no-detail-shell 检查

本轮没有运行全仓 L2。原 L2 门禁中的 1 项真实 X Cookie 用例仍按环境缺凭据跳过，本轮没有伪造凭据。

## 4. 收口边界

本报告是在现有并行未提交工作树上完成的，未清理、暂存或覆盖其他未提交文件。根据第三阶段裁决更新了与合法小尺寸下载和单任务停止明确冲突的旧测试断言。未发现未裁决的新业务歧义，也没有留下本轮 48 项的未解决项。

