# B05 M2 · 整改 r3（二审增量 r2 FAIL/3）

判据 = 项目最高要求（五项）——逐条自证见 §5。
证据原文：`artifacts/B05/evidence/m2-fix-r3-gate.txt`（末行 `FIX_M2_R3: PASS`）。
二审依据：`artifacts/B05/m2-second-review-r2.md` §3（M2S2-01/02/03）。

## 1. 三条

| 项 | 改前 | 改后（文件:行） | 实跑证据 | 说明 |
|---|---|---|---|---|
| **M2S2-01** 重复点击「加载更多」把同一页追加两次 | `seekTo` 无在途/已完成判定；`loadMore()` 每次读 `page+1` 后直接 append。双击 400ms 延迟响应实测 `items=50 / unique=45 / PAGE_REQUESTS=2` | `src/web/waterfall/WaterfallPage.vue:68` 增 `pendingPage`（在途目标页，非第二份分页状态）；`:158` 在途直接返回（不重复发起）；`:159` 追加目标不大于当前页直接返回（不重复追加）；`:160` 记账、`:174` finally 清理；`:154-176` 全在既有 `seekTo` 提交职责内 | **红态**（临时移除 `:158-159` 两行守卫并重建）：`paging.spec.js` 的 118/119 用例在 `toHaveCount(45)` 处 FAIL —— `Expected: 45 / Received: 50`（`evidence/m2-fix-r3-red.txt`）。**绿态**（恢复守卫、重建）：同用例 `1 passed`（`m2-fix-r3-green.txt`）；探针 `DOUBLE_MORE={"items":45,"unique":45,"page":2,"pageCount":2,"pendingPage":null}`、`PAGE_REQUESTS=1`（`m2-fix-r3-probe.txt`） | 未用 Set 清洗、未另存页状态、未加旁路；单点收口后 M3 页码跳转可直接复用同一在途标记 |
| **M2S2-02** 翻译端点仍无生产消费者 | `GET /api/waterfall/tag-cn`（`routes.js` 路由项＋`tagCNMapping` 惰性读取＋`readFileSync` import＋头注释声明）唯一调用方是 E2E `page.evaluate` 直取 | 删除路由项与 `tagCNMapping`／`readFileSync`（`src/server/waterfall/routes.js:6-7` 头注释改「端点随 M4」，`:13` 起 import 表不再含 fs，`:41-42` 直接 return 路由表）；`src/server/main.js:310` 注释改「标签中文映射端点随 M4」；`tests/unit/platform/m7-negatives.test.js:127` 读面清单删去 `/tag-cn`（现只列 `/api/waterfall`、`/page`） | `grep -rn "tag-cn" src/server/waterfall src/web` 只剩 `routes.js:6` 的 M4 归属注释；探针 `TAG_ENDPOINT=404`；数据文件仍在 `DICT_FILE_KEYS=11790`（`src/server/tag-cn.json` 388749 B），`sources/SOURCE_RECORD.json:114` 登记与 `evidence/old-translation-repro.md` 未动 | `tests/e2e/waterfall/tag-display.spec.js:23` 「41 保留原文」删去端点直取（含 `ids` 未用变量），只留页面缺席反证：无 `[ 译 ]` 形态、无 `.img_detail_tag`／`tag-*` 构件、卡内无标签文本；`routes.test.js` 本无该端点用例，无 skip 遗留 |
| **M2S2-03** 亮度工具建立不存在的非法输入回退与多余公开面 | `relativeLuminance` 导出，解析 `#rgb`／`#rrggbb`／`rgb()`／`rgba()`，带通道长度/有限值校验与 0—255 钳制，非法输入经 NaN 回退暗底；单测锁 `'not-a-color' → #fff`、锁 `rgb()`/`rgba()` 两支 | `src/web/waterfall/waterfall-model.js:47-58` 收回为模块私有 `function relativeLuminance(hex)`，只按 tokens 实际写法（`#rgb`／`#rrggbb`）解析，删 rgb()/rgba() 解析、删校验与钳制；`:61` 只保留 `adaptiveForeground` 一个公开面，注释删「无法解析按暗底处理」 | `MODEL_EXPORTS=["adaptiveForeground","anchorWorkOf","cardInstanceKey","displaySourceRow","pageQuery","sourceIdDisplay","statusBadge","viewQuery"]`（无 `relativeLuminance`）；`FOREGROUND={"light":"#001d35","dark":"#fff"}`；单测两支 `assert.equal` + `assert.notEqual` 绿；e2e 亮底实色 `rgb(0, 29, 53)` 断言仍绿 | 未改成 `#001d35`/`#fff` 硬编码二分：仍按 WCAG 相对亮度与阈值 0.5 计算，只是不再处理不存在的输入 |
| **体积拆分**（规则 2 机检触发） | r3 新增断言后 `tests/e2e/waterfall/waterfall.spec.js` = **20753 B**（钩子口径 `LIMIT=20000`，`CODE_COUNT=1`） | 按功能边界拆出 `tests/e2e/waterfall/paging.spec.js`（6790 B）：118/119、121、664、24 多页四例连带其段首说明；`waterfall.spec.js` 回 14284 B；用例名与断言逐字未改 | 拆分后 `node ...cli.js test tests/e2e/waterfall` **35 passed**（`paging.spec.js` 4 例在列）；体积机检 `ALL_COUNT=2 / CODE_COUNT=0` | 未压缩代码、未调阈值、未 `--no-verify`；拆出组自带环境（45 张／长图／双页），与共享 12 张基线本来就是分开的 |

## 2. 记录层同步

- `artifacts/B05/m2-seq-table.md` seq 41 行：证据列改为「数据文件＋来源登记＋旧行为复现＋页面缺席反证」，缺段补「端点亦于 r3 删除，与 `tag-cn.js` 同批随 M4」；seq 24/30 行的用例文件指针改 `paging.spec.js`（名不变，避免指向已移动文件）。
- `artifacts/B05/m2-report.md`：§6 增 r3 补正句（端点不再属 M2 证据）；新增 §11 记录本轮三条＋拆分＋gate＋五项自证。旧段未改（保留 r2 时点记录）。
- 未做：`m2-fix-r2.md` 的 `waterfall.spec.js::…` 指针按 r2 时点保留（该文件当时确在 `waterfall.spec.js`）；方案未改——§5.1:227 端点行、§14.2 T/E 11 件清单需主控同步（端点归 M4、文件 12 件）。

## 3. 禁止项自查

- 未改 `sources/frozen/`、`fill.json`、`rule-table.md`、既有审核报告；未动方案。
- 未新建整改补丁文件；`paging.spec.js` 是规则 2 触发的功能拆分（测试文件），非补丁。
- 未引入新依赖/图标库/第二套状态；未为端点造标签展示位或假调用。
- 未留 skip／未删既有断言：`tag-display.spec.js` 的删除理由是「被测端点已不存在」；`waterfall-model.test.js` 删的三条断言均属被删的非法输入回退合同。

## 4. 复跑指令（原文见 gate 文件）

```text
node --test                                                              936 tests / 935 pass / 0 fail / 1 skip
node node_modules/@playwright/test/cli.js test tests/e2e/waterfall        35 passed
node node_modules/@playwright/test/cli.js test                            265 passed / 2 skipped
node tools/verify-batch-plan.mjs                                          PASS V1–V7
node tools/verify-schedule.mjs                                            PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05                                     PASS BATCH-TABLE B05
node tools/verify-readers.mjs                                             PASS ZERO-READER keys=863
体积（src,tests，>20000 B）                                               ALL_COUNT=2  CODE_COUNT=0
node D:/tmp/b05-fp.cjs                                                    FILE=398 BYTES=26348 SHA=f0f71159…80ab
```

`test-results/` 目录 ACL 只给 `Users` 读权限（二审沙箱写入后本机无法删写），故 E2E 一律用 `--output=D:/tmp/…`：只改输出目录，不改测试、不改配置。

## 5. 五项自证

1. **功能完整**：三条阻断各有改后位置＋实跑输出（红/绿对照＋探针＋用例）；25 行判定仍 13/12/0，seq 41 缺段去向随 r3 修订；未交付实体全部有 `@B05/M4｜M5`／`@B06` 归属。**成立。**
2. **模块化**：改动落既有职责文件；唯一新增文件是按功能边界拆出的测试文件（规则 2 触发），拆分后 14284／6790 B，`CODE_COUNT=0`；领域纯函数仍可脱离 UI 单测。**成立。**
3. **禁止补丁套补丁**：重复提交在既有 `seekTo` 单点收口，无追加后清洗、无第二份页状态；端点直接删除而非加「仅供验收」旁路；亮度保留单一实现与阈值计算。**成立。**
4. **禁止给不存在的东西加判定**：本轮**减少**公开面——删 1 个零生产消费者端点（连同读取/错误分支）、删 1 个仅供单测的导出、删非法输入回退合同与其 3 条断言；未新增任何公开面、兜底分支或不可达分支。**成立。**
5. **必须留下良好的修改空间**：在途关系只有 `pendingPage`＋在途守卫（末页入口由模板 `v-if` 收起），M3 页码跳转直接复用；M4 建端点与 `tag-cn.js` 同批出现，不带历史包袱；`adaptiveForeground` 单点承接 B06 真实图像明暗。**成立。**
