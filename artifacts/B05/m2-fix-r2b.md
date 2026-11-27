# B05 M2 · 记录层补正 r2b（PC2-08 悬空引用）

判据 = 项目最高要求（五项）——本轮只改注释与方案登记，逐条自证见 §5。
证据原文：`artifacts/B05/evidence/m2-fix-r2b-check.txt`（末行 `FIX_M2_R2B: PASS`）。

## 1. 主改动

| 位置 | 改前 | 改后 | grep 核对结果 |
|---|---|---|---|
| `tests/e2e/waterfall/tag-display.spec.js:1` | `// B05 M2 e2e：标签展示面（seq 41/51/1040，B05-R3）。` | `// B05 M2 e2e：标签展示面缺席反证（seq 41/51/1040，B05-R3）。` | 改后不再把本文件称「展示面」，与 M2 只交缺席反证一致 |
| `:3` | `…不新增标签展示位／控件／卡片信息区——本 M 在 UI 上` | `…不新增标签展示位／控件／卡片信息区——M2 在 UI 上` | 「本 M」在 M4 复用文件时会歧义，改显式批次 |
| `:5` | `// 翻译四态（真实标签/成功/失败/选文不跳变）由 T/U/tag-cn.test.js 承载；旧翻译行为运行复现另见` | `// 翻译四态（真实标签/成功/失败/选文不跳变）随 B05-R3 在 M4 交付（方案变更 r2：\`plan-change-r2.md\`）；` | **原指针悬空**：`tests/unit/waterfall/tag-cn.test.js` 已按 M2S-08 删除（`grep -rn "tag-cn.test" tests` 改前唯一命中即本行） |
| `:6` | （合并到上行同句） | `// M2 期不建 \`tag-cn.js\` 与四态单测，避免零消费者公开面。旧翻译行为运行复现另见` | 新增的是负向声明，不是指向已删文件的指针 |
| `:2`、`:4`、`:7` | 方案 §7 口径、数据生产链可用、`artifacts/B05/evidence/old-translation-repro.md` | 原文保留 | 三处均无悬空（`old-translation-repro.md` 在册，`/api/waterfall/tag-cn` 端点 `routes.js:91` 在册） |

测试逻辑：第 8 行起 `import`、`beforeAll`／`afterAll`、三个用例（`'41 保留原文'`、`'51 无纠错词典'`、`'1040 标签展示位'`）零改动；`node --test` 936 tests／935 pass／0 fail／1 skip 与 r2 收工一致。

## 2. 方案（`artifacts/B05/construction-plan.md`）四处补标

PC2-08 原文点名 `§7:336`／`§9:527`／`§10.1:550` 三处；前两处已由 `plan-change-r2.md` 落点 4 修好（现文已含「变更 r2：…随 B05-R3 归 M4」），第三处及三处前瞻清单本轮补标：

| 位置 | 改前 | 改后 | grep 核对结果 |
|---|---|---|---|
| `:157`（§3.1 数据文件表，消费方列） | `\`web/waterfall/tag-cn.js\`（经 \`GET /api/waterfall/tag-cn\` 只读取，§5.1）` | `\`web/waterfall/tag-cn.js\`（**M4 建，变更 r2**；经 … 只读取，§5.1）` | 该文件 M4 才建，原表读起来像已在本批存在 |
| `:285`（§6.1 前端文件表） | `…失败不跳变 \| 3100 \| 组件内缓存 \| 不拆 \|` | `…失败不跳变。**M4 建，变更 r2**（M2 不建，避免零消费者公开面） \| 3100 \| …` | 同上；文件行保留（方案变更 r2 明示 §3.1／§14.2 文件计数不变） |
| `:550`（§10.1 单元层覆盖） | `…外链构造、键位冲突、翻译四态、七入口常量…` | `…键位冲突、翻译四态（**随 M4 建，变更 r2**）、七入口常量…` | 原句把「翻译四态」列为现役单元覆盖，而对应单测已删 = 证据链空转 |
| `:695`（§14.2 T/U 预算表） | `\| T/U \| \`tests/unit/waterfall/tag-cn.test.js\` \| 9000 \| 不拆；…` | 预算列补 `**M4 建，变更 r2**；` 前缀 | 同上；预算与行数不变 |

字节：145322 → 145474 B（+152 B，无行增删、无计数变化）；四校验器复跑仍 `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B05`／`PASS ZERO-READER keys=866`。

## 3. 全仓 grep 逐条判定（`grep -rn "tag-cn.test\|tag-cn\.js" src tests artifacts/B05/*.md`）

**A. 活指针 → 已修**：`tests/e2e/waterfall/tag-display.spec.js:5`（唯一指向已删单测）；`construction-plan.md:157/285/550/695`（前瞻清单缺批次标注，见 §2）。

**B. 指向数据文件 `tag-cn.json`（在册，非悬空）**：`src/server/waterfall/routes.js:6/45/51`；`tests/unit/platform/m7-negatives.test.js:36/38`；`construction-plan.md:14/227/336/519/527/602/666/723/758/773`；`m2-report.md:10/22/31/39/47`。数据文件 388749 B、`sources/SOURCE_RECORD.json:114` 登记，端点 `routes.js:91` 有 e2e 直取。

**C. 删除记录（过去时，非活指针）**：`m2-fix-r2.md:110/111/174/176/184`（记录 M2S-08 删了哪些文件）；`m2-report.md:9`（同）；`m2-report.md:110`（同，且已写「随 @B05/M4 重建」）。改这些等于改写整改记录，不动。

**D. 已标 M4（无需再改）**：`m2-seq-table.md:29`（「随该区重建」）；`construction-plan.md:336/527`（plan-change-r2 落点 4）；`construction-plan.md` §10.3 B05-R3 行（「变更 r2：M2 只留缺席反证，展示面与译文四态随本列归 M4」）。

**E. 审核/整改快照（只读，不改）**：`m2-first-review-r1/r2/r3.md`、`m2-second-review-r1.md`、`m1-first-review-r4.md`、`plan-change-r2-review-r1.md`、`plan-first-review-r1/r2.md`、`plan-second-review-r4.md`、`plan-remediation-r1/r4.md`、`plan-report-r1.md`。这些文件里的 `tag-cn.js`／`tag-cn.test.js` 均是**时点陈述**（「判 FAIL 时树上有此文件」「改前状态如此」）；按派单「不改审核报告」与记录完整性，保留原样。其中 `m2-second-review-r1.md:46` 引 `tag-cn.test.js:9` 为证据，正是二审判 `partial` 的事实基础，改它即伪造审核结论。

## 4. 未改动项（按派单禁止）

- 未重建 `src/web/waterfall/tag-cn.js`／`tests/unit/waterfall/tag-cn.test.js`（M4 的活）。
- `src/` 零写入；`fill.json`／`rule-table.md`／`sources/frozen/`／既有审核报告零写入。
- 未改任何测试断言、未改测试数量（936 不变）、未加 `test.fixme`、未放宽断言。

## 5. 五项自证

1. **功能完整**：本轮是记录层补正，无规则增删；M2 交付证据（`node --test` 936/935/0、四校验器 PASS）复跑仍成立，seq 41 缺段去向在 seq 表与方案 §7/§9/§10.1/§10.3 五处均为「M4」。**成立。**
2. **模块化**：零新增文件（除本报告与证据），零新层；改动只在注释与方案登记文字。**成立。**
3. **禁止补丁套补丁**：本条修正的是「指向已删文件的注释」这一陈旧表示，属于消除第二表示，不是加兼容层；方案三处前瞻清单补批次标注，使「义务归属」一处可读，不再出现「M2 说建、树上没有」。**成立。**
4. **禁止给不存在的东西加判定**：未给已删函数补任何壳、未保留指向已删文件的证据指针；`tag-cn.js` 相关声明一律改为负向（「M2 不建」）或 M4 归属，不虚构其存在。**成立。**
5. **必须留下良好的修改空间**：下次 M4 建文件时只需按方案三处清单落地，无需再回头找「哪份报告说它在 M2」；`tag-display.spec.js` 头注释已写明 M4 归属与变更编号，M4 改断言时不会误读本文件意图。**成立。**
