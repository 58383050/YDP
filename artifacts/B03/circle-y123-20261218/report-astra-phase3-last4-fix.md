# R275 第三阶段 L2 r3 最后 4 项整改报告

- 项目批次：B03 / circle-y123-20261218
- 席位：Astra `codex/gpt-6.3-astra`
- 依据：`report-group-phase3-l2-gate-r3.md`、4 项失败日志、第三阶段裁决、`docs/change-impact-rules.md`
- 结论：4 项稳定失败已完成归因和整改，受影响直接消费方最终 129/129 通过。
- 范围边界：未运行全仓 L2，未提交或推送，未重启生产服务，未修改 `.data/r275.db`。

## 1. 四项失败处理

### 1030-visit-filename 的 2 项

适配器返回新标签但没有分类时，下载链曾回退使用旧卡片分类，错误隐藏 `alpha`。已修复 `src/server/download/card-resolver.js`。

当前规则如下：

- 适配器明确返回分类时使用适配器分类。
- 适配器没有返回分类且返回标签与卡片标签相同，可以沿用同一事实的已有分类。
- 适配器返回了不同标签但没有分类时，分类按空对象处理，不借用旧卡片分类。
- general 过滤继续在本地名称转换前依据原始标签事实执行。

gallery=false 和 gallery=true 两项均通过。

### 541-gallery-bound-name

上一轮为满足现行 Y>D>P 名称优先级而统一了归档名称选举，旧测试仍期待 Y 失效后 P 越过 D。该断言与当前名称裁决冲突，已更新为 D。

同时保留以下有效行为：

- Y 账号有效时 Y 名优先。
- Y 账号归档或解绑后，D 优先于 P。
- Y 恢复后重新优先。
- 名称选举继续支持动态站点来源。

### 119-all-sites

名称选举修正初版丢失动态站点的排序事实。已恢复动态来源通过既有 `artistSites` 排序加入 Y>D>P 之后的名称候选，保留唯一名称权威。全站点绑定菜单、徽标唯一性和目录选举复测通过。

## 2. 定向验证

命令为：

```
node --test --test-concurrency=1 <phase3-last4 affected direct-consumer tests>
```

结果：

- **129 tests**
- **129 pass**
- **0 fail**
- **0 skipped**

证据：

- `artifacts/B03/circle-y123-20261218/phase3-last4-fix/direct-consumers.log`

覆盖内容包括：

- 1030 五站正式命名、分类、gallery 解析和超长标签
- 71 来源维度选择与分类事实消费
- 541 归档名称选举
- 593 历史 gallery 改名和 mpkg/bin 同步
- 479 合作首位个人归属和纯社团归档
- 119 全站点绑定菜单与动态来源目录选举
- 135、88、registry、516 直接消费方

## 3. 结构守卫与 L0

结构守卫全部通过：

- `verify-batch-plan.mjs` PASS V1–V7
- `verify-schedule.mjs` PASS
- `verify-batch-table.mjs B05` PASS
- `verify-readers.mjs` PASS ZERO-READER
- `git diff --check` PASS

证据目录：

`artifacts/B03/circle-y123-20261218/phase3-last4-fix/`

L0：PASS

- git diff check PASS
- cached diff check PASS
- 20KB code-size PASS，检查 12 个产品路径
- verify-readers PASS
- scan-no-detail-shell PASS

L0 证据：

- `artifacts/B03/circle-y123-20261218/phase3-last4-fix/l0.log`
- `artifacts/B03/circle-y123-20261218/phase3-last4-fix/validation.json`

本轮没有运行全仓 L2。工作树中的并行未提交改动已保留。

