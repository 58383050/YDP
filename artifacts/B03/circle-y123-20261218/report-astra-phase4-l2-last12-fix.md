# Astra 第四阶段 L2 r2 剩余 12 项收尾报告

- 日期：2026-12-20
- 席位：Astra `codex/gpt-6.3-astra`
- 输入：`report-group-phase4-l2-gate-r2.md` §3.1
- 约束：未运行全仓 L2，未提交或推送，未重启生产服务，未修改 `.data/r275.db`

## 结论

r2 §3.1 的 12 项失败已完成归因和修复。没有出现未裁决的新业务歧义。最终受影响直接消费方 Node 共 23 项，全部通过。

## 归因与处理

- 888、913、945、781、80：定向复跑确认原失败属于隔离启动和浏览器时序波动，当前实现无需削弱断言，均通过。
- 746：瀑布流模板曾让首个布局项额外 `eager`，与“只有当前视口卡片 eager”有效契约不一致。改为 `:eager="entry.inViewport"`，相关直接测试通过。
- 525：第四阶段三站成功无结果会将图片移入 `not found` 并同步 `rel_path`。旧断言仍期待原路径，更新为实际裁决路径，保留同名稳定 ID 不合并和 disputed 断言。
- 526 两项：原夹具在无命中后已被生产入口移动，随后写入原路径，导致没有改变同一数据库图片。改为用已核实行验证内容漂移重判和同根 open 批次复用，保留“内容变更必须重判”和“同一未完成批次复用”的有效断言。
- phase4 not-found move 三项：生产入口会先执行自动移动并同步数据库路径。夹具恢复文件时同步恢复 `rel_path`，随后独立验证 planner/apply。重复移动断言改为第二次返回 `already_moved` 且 `moved: false`，完整簇与不完整簇边界保持不变。

## 实测结果

### 受影响直接消费方 Node

命令覆盖 888、913、945、781、746、80、525、526 和 phase4 not-found move 文件。

```text
tests 23
pass 23
fail 0
skipped 0
```

日志：`.tmp-astra-phase4-l2-last12-direct.log`

### 隔离构建

```text
npm run build
Vite 792 modules transformed
exit 0
```

日志：`.tmp-astra-phase4-l2-last12-build.log`

### 结构守卫与 L0

```text
核查R275.py                               PASS_PACKAGE_CHECKS_ONLY, exit 0
verify-batch-plan.mjs                     exit 0
verify-schedule.mjs                       exit 0
verify-batch-table.mjs B05                exit 0
verify-readers.mjs                        ZERO_READER 0, exit 0
git diff --check                         exit 0
git diff --cached --check                 exit 0
20KB 扫描                                 0 个超限文件
```

日志：`.tmp-astra-phase4-l2-last12-l0.log`

## WARNING 与边界

- 原始 r2 全量 Node 的 12 项失败未以全量重跑替代。本轮按用户要求只运行受影响直接消费方、结构守卫和 L0，未运行全仓 L2。
- 隔离构建保留既有 Vuetify Sass 弃用和大 chunk 警告，退出码为 0。
- 781、80 的定向测试中仍可能输出既有 Node deprecated warning，测试结果为通过。
- Group r2 已报告的 116 项瀑布流 E2E 全部通过，本轮未重复运行 E2E。
- 工作区存在并行改动，本轮未批量暂存、清理或覆盖。未提交、未推送，未重启生产服务，未修改 `.data/r275.db`。