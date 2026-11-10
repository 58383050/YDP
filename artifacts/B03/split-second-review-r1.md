> 本文件由主控从 codex 只读二审会话输出（`D:/tmp/split-sr1.last`）原样落盘；codex 沙箱只读，未能自写。
> 编码修复（2026-11-11 01:1x，主控）：初版落盘时 UTF-8 字节被按 GBK 二次解码，全文乱码；本条为同一来源的重落盘，正文未改一字。

当前文件系统为只读，**未写入** `artifacts/B03/split-second-review-r1.md`。以下为报告正文。

## 结论

**FAIL，阻断 1 项：现有 Playwright 输出未验证拆分后的前端构建。**

拆分职责、依赖方向、helpers 与纯派生边界未发现阻断。迁移用例的逐字保留已取得独立对照证据。

本轮实测：

| 检查 | 实际结果 |
|---|---|
| `>20000 B` 文件计数 | `0` |
| 四条校验器 | 全部 PASS；`ZERO-READER keys=582` |
| 四个 port-pool 测试文件、panel-model、dependency-direction | `34 tests / 34 pass / 0 fail` |
| `node --test` | `642 tests / 229 pass / 412 fail / 1 skip`；收集到 412 条 `EPERM` 权限错误 |
| 需求包完整性 | `PASS_PACKAGE_CHECKS_ONLY` |
| Playwright | **未执行**；会写入截图与结果目录，超出本轮只读边界 |
| 当前候选重新构建 | **未执行**；只读沙箱不允许写入构建产物 |

全量测试因 `EPERM: operation not permitted, mkdtemp` 未完成有效验收，本轮不记为通过，也不将其判作产品回归。

## 对一审的复核

1. **体积：同意。** 全仓 `src/tests` 超限数为 0；钩子仍为 `LIMIT=20000`。

2. **功能边界：同意。** 确认写入、台账传输、列表几何、纯派生和测试规则簇均有明确职责；未发现按行数均分或纯转发壳。

3. **kind 分派：同意现有结构。** [review.js:141](/D:/program%20files/tools/codeg-YDP/src/server/attribution/review.js:141) 保留 kind 到处理函数的唯一分派，`confirm.js` 承载写入体，没有新增第二张 kind 分派表。  
   机检的实际范围需要准确表述：[dependency-direction.test.js:74](/D:/program%20files/tools/codeg-YDP/tests/unit/attribution/dependency-direction.test.js:74) 只检查归属域中包含 `'work_owner_pending'` 的文件，并不证明所有 kind 字面量全仓唯一。

4. **调用面与 helpers：同意。** 新增导出均有实际调用方。内存 AST 对照确认 `receive/decide`、六个 port-pool 夹具声明、四个 refresh 夹具声明与拆前一致；`workbench-seed.js` 保留原种子流程，以返回值替代原 `ids` 赋值。未发现第二套产品规则实现。

5. **行为等价：不同意原证据足以直接判 PASS。** 一审 [split-first-review-r1.md:39](/D:/program%20files/tools/codeg-YDP/artifacts/B03/split-first-review-r1.md:39) 所用“计数＋拆后断言＋导入闭合”不能单独证明断言未删改。

   本席已补到拆前文本：本次施工日志 `D:/tmp/split20k.out` 的七次完整 Read 结果可恢复原文件；恢复体积与声明一致，`ArtistPanel.vue` 按 CRLF 还原后为 26590 B。随后逐个比较顶层 `test(...)` 全文，得到：

   ```text
   decisions  21 → 21
   port-pool  27 → 27
   workbench  17 → 17
   refresh    10 → 10
   missing=0，added=0，duplicates=0，测试体变化=0
   各目标文件内相对顺序保持
   ```

   按同一日志重放 Write/Edit/MultiEdit，26 个现存文件与当前候选文本全部一致，三个原测试文件确已删除。因此**测试迁移对照缺口已补，不另计阻断**；前端运行证据仍有下述 E01。

6. **依赖及 model 边界：同意。** 两个 model 只读取参数、产生派生结果，没有 Vue、DOM、网络、store 写入或组件生命周期。可变界面状态仍由组件持有。服务端依赖图检查通过。

7. **无补丁链：同意。** 未发现兼容壳、重复旧实现或覆写链。撤销簇继续留在 16514 B 的 `review.js` 可以接受；`cssVars` 留在界面组件也符合职责。  
   一审“零 import 才能被 Node 裸加载”的绝对说法不成立，但不影响本次边界结论。

8. **运行证据：部分不同意。** 一审记录的全量 Node 输出与施工日志中的实际输出相符；本轮独立复跑受沙箱限制，不能记成全绿。更关键的是，[施工报告:63](/D:/program%20files/tools/codeg-YDP/artifacts/B03/split20k-report.md:63) 将 `83 passed` 用作前端重构验证，该结论不成立，见 E01。

测试执行语义另核：三个 workbench spec 各自创建、关闭 m3-env；临时库和空闲端口独立。decisions、refresh 用例各建夹具，port-pool 用例各建池。未发现跨文件可变态或依赖其他文件执行结果。

非阻断勘误：“新增 18 个文件”实际位于 `split20k-plan.md:92`，表列为 22 个；一审引用的 `split20k-report.md:92` 不存在。

## 阻断明细

### SPLIT-SR1-E01：Playwright 使用拆前构建，前端拆分缺少有效运行证据

- **位置：** [split20k-report.md:63](/D:/program%20files/tools/codeg-YDP/artifacts/B03/split20k-report.md:63)。
- **原文摘录：**“画师侧栏全量（panel-shell/source-manager 等）同步验证 ArtistPanel/PanelList/ReviewItem 重构。”
- **违反判据：**第 **1 项，功能完整须有可运行证据**。

证据链：

1. [m3-env.js:31](/D:/program%20files/tools/codeg-YDP/tests/e2e/fixtures/m3-env.js:31) 将静态根固定为 `dist/web`；第 77 行据此提供页面。
2. [playwright.config.js:17](/D:/program%20files/tools/codeg-YDP/playwright.config.js:17) 只启动 `node src/server/main.js`，没有构建步骤。
3. [dist/web/index.html:8](/D:/program%20files/tools/codeg-YDP/dist/web/index.html:8) 加载 `index-PMYtpaxe.js`。该包第 6 行仍是拆前结构：`ArtistPanel.components` 直接包含 `ArtistRow/EmptyState/FastScroll/SearchCandidates`，自身仍持有四个滚动状态；包中没有 `PanelList`、`scrollerRect`、`focusArtist`。
4. 构建产物修改时间为 **2026-11-10 05:59:50**；`PanelList.vue`、`ArtistPanel.vue`、`ReviewItem.vue` 的修改时间分别为当日 **23:11:44、23:13:18、23:26:05**。施工日志记录的两次 Playwright 命令均没有此前重建步骤。

因此，`83 passed` 可以证明该静态构建上的测试通过，**不能证明本次父子组件接线、滚动恢复及 model 接入已经运行通过**。

**整改与关闭办法：**在允许写入构建及测试产物的执行环境，对当前一致候选先运行 `npm run build`，成功后运行 `npx playwright test`；追加构建、测试实际输出及对应构建包标识。测试必须加载该次构建，再据实际结果复审本项。

FINAL: FAIL/1