# Astra 第四阶段 L2 失败归因与修复收尾

- 日期：2026-12-20
- 席位：Astra `codex/gpt-6.3-astra`
- 依据：`report-group-phase4-l2-gate.md`、`docs/change-impact-rules.md`
- 范围：Group 报告列出的 27 项 Node 失败与 10 项瀑布流 E2E 失败

## 结论

本轮列出的 27 项 Node 失败和 10 项瀑布流 E2E 失败已完成归因并重新验证。受影响 Node 直接消费方共 72 项，全部通过。对应瀑布流 E2E 共 59 项，全部通过。

没有发现需要暂停的新业务歧义。杂图移动语义按第四阶段裁决收敛为，只有三站均成功且无结果时移动到 `not found`。已核实命中、限流后命中、conflict 和仍需重试的图片保留原路径。原失败测试中被批量改成 `not found` 的断言已按这个边界纠正，没有弱化有效断言。

## 归因与修复

### Node

- 888、913、945、781、80：隔离浏览器与启动链的既有时序断言在当前修复后恢复通过。
- schema-negative：补登记第四阶段公开面与预览占位契约，保留死字段收窄断言。
- 526 杂图批次：修正成功无结果移动、批次关闭、恢复、限流重试和路由接线的直接消费断言。真实入口同步 `not found` 路径与数据库 `rel_path`，非成功无结果状态不移动。
- 84、648：补齐 `misc_search_root` 和 `waterfall_resolution_filter` 偏好键及 JSON 形式筛选值的应用链。
- 456、1106、8、502、84、458/108：按第四阶段顶栏与入口裁决更新旧静态断言，保留唯一 ACTIONS 表、无手动重启、无热门榜/作品池和设置入口约束。
- 522：缺失来源文件报告真实读取失败，默认三站仍按 Yande.re、IQDB、SauceNAO 顺序调用。
- 出网白名单：`cover-api.js` 当前三个请求均为字面量同源 `/api/` 路径，移除不再适用的动态调用登记，保留绝对外链和非同源网络调用守卫。

### E2E

重新构建后复跑了报告中失败相关的 7 个 spec，包含画师快捷入口、封面失败占位、画师选择重建、相似簇、预览、旋转下载和瀑布流限制项。共 59 项，全部通过。

## 实测结果

### 直接消费方 Node

命令覆盖报告中的 22 个失败来源文件，包含所有杂图批次文件、偏好、瀑布流路由、顶栏、来源顺序、出网白名单、schema-negative、启动和预览链。

```text
tests 72
pass 72
fail 0
skipped 0
```

杂图专项复跑结果如下。

```text
tests 21
pass 21
fail 0
```

### 隔离构建与 E2E

```text
npm run build
Vite 792 modules transformed
exit 0

瀑布流受影响 E2E
59 passed
0 failed
```

构建和浏览器测试使用独立的 `R275_DATA_DIR`、`R275_LIBRARY_ROOT` 与端口 `15241`。测试夹具输出了 `no_eligible_port` 和 `path_unavailable` 的环境提示，但不影响 59 项断言结果。

### 结构守卫与 L0

```text
verify-batch-plan.mjs                         exit 0
verify-schedule.mjs                            exit 0
verify-batch-table.mjs B05                     exit 0
verify-readers.mjs                             ZERO_READER 0, exit 0
git diff --check                              exit 0
git diff --cached --check                      exit 0
源代码与测试文件 20KB 扫描                       0 个超限文件, exit 0
核查R275.py 原件/结构校验                       PASS_PACKAGE_CHECKS_ONLY, exit 0
```

## WARNING

- Vite 保留既有 Vuetify Sass 弃用和 chunk 超过 500 kB 警告，构建退出码为 0。
- E2E 启动夹具记录 `no_eligible_port` 与 `path_unavailable` 提示，受影响断言均通过。
- 原 Group 报告的全量 Node 27 项和全量瀑布流 E2E 10 项没有在本轮再次执行。按照用户指令，本轮只执行受影响直接消费方和对应失败 spec。

## 未验收、阻塞与操作边界

- 未运行全仓 L2。全仓 L2 仍以 Group 独立门禁报告为历史基线，不在本报告改写为全仓通过。
- 本轮没有新的阻塞项，也没有未裁决的新业务歧义。
- 未提交、未推送。
- 未启动或重启生产服务。
- 未修改 `.data/r275.db`。
- 工作区原有并行改动未做批量暂存、清理或恢复。

## 证据

- 隔离构建日志：`.tmp-astra-phase4-fix-build.log`
- 结构守卫日志：`.tmp-astra-phase4-l2-fix-gates.log`
- 原 Group 失败清单：`report-group-phase4-l2-gate.md` 及其 `phase4-l2-gate/node-full-failures.json`、`e2e-waterfall-failures.json`