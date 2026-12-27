# R275 第三阶段 L2 r2 最后一项整改报告

- 项目批次：B03 / circle-y123-20261218
- 席位：Astra `codex/gpt-6.3-astra`
- 依据：`report-group-phase3-l2-gate-r2.md`、`case-1030-booru-filename-1.log`、第三阶段裁决、`docs/change-impact-rules.md`
- 结论：唯一稳定失败已修复，补丁新增测试和受影响直接消费方全部通过。
- 范围边界：未运行全仓 L2，未提交或推送，未重启生产服务，未修改 `.data/r275.db`。

## 1. 稳定失败归因和修复

失败用例：

`tests/unit/download/1030-booru-filename.test.mjs`
`1030 首个标签本身超限也不能切开字符或突破上限`

根因是统一命名构造器在 `requiredTag` 画师标签本身超过 240 UTF-8 字节时，仍无条件把该标签写入文件名。修复位于 `src/server/library/naming.js`。

当前行为如下：

- 先按完整标签计算 UTF-8 字节预算。
- 画师标签超过完整文件名上限时省略该标签。
- 保留 `站点 PID.扩展名` 合法基础名。
- 不切开 UTF-8 字符，不突破 240 字节上限。
- 正常长度画师和其他标签继续按统一 Ordinal 排序并保留画师。

## 2. 补丁新增测试中发现并修复的真实缺陷

主控已应用：

`artifacts/B03/circle-y123-20261218/phase3-attribution-naming-coverage-close-tests.patch`

该补丁的新增测试暴露了两个产品问题，均已修复。

1. `general` 分类过滤在本地化标签之后执行，导致分类标签无法匹配原始分类事实。修复 `src/server/download/naming.js`，先依据原始标签分类过滤，再做本地名称转换。
2. 历史名称选择通过动态站点列表时把 P 排在 D 前面，导致 Y 缺失、D 可用、P 有名称时错误选择 P。修复 `src/server/identity/names.js`，统一使用现行 Y>D>P 名称权威顺序。
3. 适配器未提供分类信息时，卡片链曾用空对象覆盖卡片已有分类事实。修复 `src/server/download/card-resolver.js`，仅在适配器明确提供分类时覆盖，否则沿用卡片事实。

这些修复没有弱化负例或增加第二套命名规则。

## 3. 定向验证

补丁新增测试及相关直接消费方：

```
node --test --test-concurrency=1 <phase3 attribution/naming coverage affected tests>
```

结果：

- **128 tests**
- **128 pass**
- **0 fail**
- **0 skipped**

证据：

- `artifacts/B03/circle-y123-20261218/phase3-last1-targeted.log`

覆盖包括：

- 1030 五站命名、旧 gallery 识别、短前缀识别、UTF-8 240 字节边界和超长首标签
- 71 Y/D/P 来源维度选择、general 过滤、标签优先级和名称优先级
- 479 合作作品首位个人归属和纯社团归档
- 593 历史 gallery 图片、mpkg/bin、重复扫描和回滚
- 25/539/549/562/835 归属、候选、拆分、导入和名称消费闭包
- 直接消费方与身份边界负例

## 4. L0 和边界

L0 命令针对本轮受影响产品路径执行，结果为 PASS。

证据：

- `artifacts/B03/circle-y123-20261218/phase3-last1-fix/l0.log`
- `artifacts/B03/circle-y123-20261218/phase3-last1-fix/validation.json`

L0 明细：

- git diff check PASS
- cached diff check PASS
- 20KB code-size PASS，检查 13 个路径
- verify-readers PASS
- scan-no-detail-shell PASS

本轮未运行全仓 L2。工作树中的并行未提交改动已保留，未做批量清理、暂存或覆盖。

