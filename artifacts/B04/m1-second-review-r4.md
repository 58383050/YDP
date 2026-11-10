## 结论

**PASS，阻断 0。BSR3-E01：关闭。** 关闭判定已复用包含 `failed_retryable` 的既有谓词，上一轮“跨轮成功清空发布残留后误关旧轮”的路径被拦住；新增用例同时覆盖失败任务阻止关闭、重试完成后正常关闭。E03/E04/N01、E01/E02/E05 按本轮范围不重开。动态命令被守卫拒绝的部分均记为未执行，不作为新增阻断。

## 逐项判定

以下源码路径以 `src/server/crawl/` 为前缀；报告路径以 `artifacts/B04/` 为前缀。

| 项 | PASS/FAIL | 依据 |
|---|---|---|
| BSR3-E01：关闭前置唯一 | PASS | `rounds.js:30—35`：先检查 `roundHasUnsettledTasks`，再检查 `countPendingWorks`，最后执行关闭。`repository.js:50—55` 的未定任务集合明确包含 `failed_retryable`。 |
| `afterTask` 无重复关闭判定 | PASS | `engine.js:110—115` 对 settling 轮依次发布、委托 `closeIfIdle` 关闭；`:111` 的同源谓词用于扫描完成转换，属于不同生命周期动作，没有复制关闭前置。 |
| 新用例覆盖旧反例 | PASS | `tests/integration/crawl/gates-flow.test.js:171—218` 共 12 条断言，四段分别为 4／2／4／2 条；覆盖旧轮失败残留、重试任务取数失败、跨轮成功仍不得关闭旧轮、重试完成后关闭。 |
| 用例通过公开 API 制造状态 | PASS | `gates-flow.test.js:177—178` 注入取数异常，`:197` 经 `executeTask` 形成失败状态；`:215` 经 `runTasks` 完成重试。对该文件搜索状态写入方法及直接 `.status =` 均为 0 命中。 |
| 删除面与读者 | PASS | `rg -n countActiveTasks src tests` 无输出、退出码 1，即 0 命中。既有 `roundHasUnsettledTasks` 有 `engine.js:111`、`rounds.js:31` 两处消费；未新增导出。归档 `evidence/m1-node.txt:1591` 为 `PASS ZERO-READER keys=634`，与本轮删除唯一导出相符；本轮动态复算未执行。 |
| 最终可关闭，发布口径保持 | PASS | `engine.js:128—131` 将失败任务回队并重试；用例 `:216—217` 断言任务 done 后 R1 closed。`gates.js:30—47` 仍消费跨轮最新回执，仅翻转 `gate_pending`，没有新增发布旁路。 |
| 六条报告锚点抽核 | PASS | `m1-report.md:49` 的 R:15、`:50` 的 E:88—91、`:61` 的 REPO:185、`:66` 的 REPO:200、`:67` 的 REPO:209、`:73` 的 R:30，均与当前源码 `rg -n` 输出对应。 |
| 三态与 638 登记 | PASS | 独立解析 `m1-report.md:49—78`，共 30 行：已实现 3（614／617／619）、未实现 26、待依赖 1（625 @M4），与 `:91` 一致；`:73` 的 638 仍为“未实现（欠账）”。 |
| 上轮观察项 3：旧数字 | PASS | `^test\(` 独立计数为 unit 35＋integration 22＝57；`Get-Item` 得 repository 10483 B、证据 166982 B，与报告 `:19、:29、:82、:92` 一致。旧“53 例／10260 B”已清除。 |
| 最高要求 1：功能完整 | PASS | 本轮缺陷有对应回归用例，归档实际通过记录见 `evidence/m1-node.txt:195、:1383`；修复没有把仍缺生产链的 638 改记已实现。 |
| 最高要求 2：模块化 | PASS | 改法留在轮生命周期与仓储职责内。实读 rounds／repository／gates-flow 分别为 2358／10483／14444 B，均未超限；全仓体积复算受守卫限制。 |
| 最高要求 3：禁止补丁套补丁 | PASS | 直接更正既有关闭入口，复用既有谓词并删除旧查询，没有增加新层、兼容壳或关闭旁路。 |
| 最高要求 4：禁止无对象判定 | PASS | 删除无调用方的 `countActiveTasks`，未新增公开面；没有在 `afterTask` 再叠加关闭校验。 |
| 最高要求 5：修改空间 | PASS | 未定任务集合由 `repository.js:50` 单处定义，扫描完成和轮次关闭分别消费；未在两个调用方复制状态名单。 |

沿上一轮反例第 2—5 步重新走读：

1. R1 的 t2 取数失败，`engine.js:88—91` 将其置为 `failed_retryable` 后返回，R1 保持 settling。
2. R2 成功后，`afterTask` 仍会兑现 R1 的发布残留，R1 的 pending 可以清零。
3. 随后关闭 R1 时，`roundHasUnsettledTasks(R1)` 仍为真，`rounds.js:31` 返回 false，无法落到关闭写入。
4. t2 经 `runTasks` 合法完成后，未定任务和 pending 均为空，R1 才关闭。

若恢复**包含有效实现的旧 `countActiveTasks` 口径**，第 ③ 段会得到“活动任务 0、pending 0”，错误关闭 R1，新增用例将至少在 `gates-flow.test.js:210` 失败。因此该用例能够证伪旧业务实现；本轮未执行变异试验。

## 阻断明细

无。

## 观察项

1. **旧实现回归验证的表述需收紧。** `m1-remediation-r6.md:20` 将“引用已删除导出导致失败”也纳入回归验证。这种执行错误不能证明旧关闭逻辑被状态断言捕获；证据文件 `:1381—1388` 展示的是修复后的通过记录。本审依据上述控制流和 `:210` 的明确反例断言判断用例有效，不采信缺方法导致的失败作为行为证据，故不阻断。

2. **整改报告的工作区计数有笔误。** `m1-remediation-r6.md:48` 写“3 M＋14 ??”；本轮独立 `git status --porcelain -uall -- src/ tests/` 实得 **22 行＝3 M＋19 ??**，与归档 `evidence/m1-node.txt:1601—1622` 一致。原始证据和实际文件清单正确，该摘要笔误不影响关闭判定，不升级阻断。

3. **含失败重试任务时保持未关闭属于正确语义。** GM-325/326 要求失败残留继续重试且不得谎报整轮完成；用例最后两条断言覆盖了恢复成功后的关闭出口，因此本轮修法没有形成永久阻塞。

## 本轮验证范围

已读当前交付报告、整改 r6、一审 r7；实读 rounds、repository、engine、gates、新增集成用例及共用夹具；回核 GM_F04 原件中的 GM-144／325／326，并核读归档证据的相关测试、校验和工作区段落。一审 PASS 未作为本审结论依据。

成功执行了源码及文档 `rg -n`、用例 `rg -c`、候选文件 `Get-Item`、独立 `git status`；完成三态计数、57 例分组计数及六条锚点核对。候选文件字节数与派单一致，本轮未重算 SHA256。

归档证据载有 node **699／698 pass／0 fail／1 skipped**、Playwright **83 passed**、体积 count=0 和四校验器 PASS；这些是归档结果，不是本轮独立复跑结果。

本轮 `node --test`、Playwright、四条校验器，以及一条含全仓体积汇总的组合查询，均被自动审批守卫以 `MUTABILITY_UNPROVEN` 拒绝，记为**未执行**。未绕过守卫，未修改任何文件，不据此新增阻断。

FINAL: PASS/0