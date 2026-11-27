# B05 施工 M2 · 整改 r1b（补做 O-09：上一轮被误回退）

判据＝项目最高要求五项（功能完整／模块化·单文件≤20 KB／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间）。
本轮唯一任务＝删 `--wf-gap` 两处死声明（O-09），并复核 r1 六条阻断项无连带回退。不做红→绿实验（审核方已留证于 `evidence/m2-r1-M2F-0*.txt`），不改产品代码以外任何文件。

## 1. 改动

| 项 | 改前 | 改后 | 证据 |
|---|---|---|---|
| **O-09（1/2）** `WaterfallPage.vue` 死声明 | `src/web/waterfall/WaterfallPage.vue:70` `'--wf-gap': `${WF.cardGapPx}px`,`（`cssVars()` 内） | 该行删除，`cssVars()` 现为 `:68-74`（`:70` 起为 `'--wf-radius'`）；未重排、未改其它键 | `grep -rn -- "--wf-gap" src tests` → **0 命中**；间距权威仍是 `tokens.waterfall.cardGapPx`（`WaterfallPage` 不再需要该变量，`WaterfallMasonry.vue:44-46 gapPx / :54 columnGap / :10 marginBottom` 消费同源令牌） |
| **O-09（2/2）** `WaterfallMasonry.vue` 死声明 | `src/web/waterfall/WaterfallMasonry.vue:56` `'--wf-gap': `${this.gapPx}px`,`（`gridStyle()` 内） | 该行删除，`gridStyle()` 现 `:56` 起为 `'--wf-radius'`；`columnGap`、`marginBottom` 等真消费不动 | 同上 grep 0 命中；e2e `column-gap: 8px` 断言仍绿（`waterfall.spec.js:191`），8px 唯一权威未变 |

- 只删「该行本身」；两行均独立成行、行尾逗号属该行，删除后无空行、无悬挂逗号，其余键顺序与内容零改动（`git diff` 等价为两行删除）。
- 未新建补丁文件；改动只落上述两个 `.vue`。

## 2. r1 六条阻断项复核（防连带回退）

| 阻断项 | 期望 | 实测 | 证据（命令/位置） |
|---|---|---|---|
| M2F-04 `resetRotation` | 0 | **0** | `grep -rn "resetRotation" src tests` → 无命中；`preview-model.js` 末导出为 `rotate90`（`:18`） |
| M2F-06 有效行谓词 in `src/web` | 1 | **1** | `src/web/waterfall/waterfall-model.js:36`；`external-links.js:8` import `displaySourceRow`、`:14` 消费 |
| M2F-03 `--wf-mask-light` 消费 | Masonry 1 ／ Card 1 | **1 ／ 1** | `WaterfallMasonry.vue:59` `'--wf-mask-light': WF.maskBackgroundLight`；`WaterfallCard.vue:93` `background: var(--wf-mask-light)`（`:90-94` light 分支） |
| M2F-05 `refreshError` | 在位（提示条＋失败分支） | **在位** | `WaterfallPage.vue:13` 提示条 `data-testid="waterfall-refresh-error"`；`:178-194` `refreshView()` 失败只写 `refreshError`（`:190` 成功清空、`:192` 失败赋值），不置 `state='error'` |
| M2F-01 seq 2 | `partial` | **partial** | `m2-seq-table.md:9`；缺段「`tagHref` 生产消费＝详情标签区 → @B05/M4」 |
| M2F-02 seq 41 | `partial` | **partial** | `m2-seq-table.md:25`；缺段「译文展示消费＋E2E 级四态 → @B05/M4」 |

附带核对（非本单必查，防漏）：`waterfall.spec.js` 的 `'122 刷新失败…'` 用例在位（1 处）、主题两支断言 `vuetify.theme.dark` 在位（2 处）、`m2-report.md` §9 补正节在位（1 处）、r1 红绿证据 8 份齐。**除 `--wf-gap` 外无其它回退**，故无需修回别项。

## 3. gate（原文 `evidence/m2-fix-r1b-gate.txt`）

| gate | 结果 |
|---|---|
| `npm run build` | `✓ built in 15.75s`（`.vue` 改后重建 `dist/web`，e2e 服务的是它） |
| `node --test` | tests 935 / pass 934 / **fail 0** / skipped 1 |
| `node node_modules/@playwright/test/cli.js test tests/e2e/waterfall` | **29 passed / 0 failed**（含 `'122 刷新失败…'` 与两支遮罩断言） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=867` |
| 体积（`src,tests`） | 裸命令 `ALL_COUNT=2`（`pinyin-table.json`、`tag-cn.json` 登记数据）；钩子口径 `CODE_COUNT=0` |
| `node D:/tmp/b05-fp.cjs` | `FILE=398 BYTES=26332 SHA=d4cbf3af4ff0cd4b55d3f3e6d0f058b5e85ca036e3cca76d270d98bdc824021b` |

**FIX_M2_R1B: PASS**

## 4. §五项自证

1. **功能完整**：本轮唯一义务段（O-09 删两处死声明）有可运行证据——全仓 `--wf-gap` 0 命中、间距仍由 `tokens.waterfall.cardGapPx` 单一供值、e2e `column-gap: 8px` 与 29 用例全绿；r1 六条复核逐项有命中数（0/1/1+1/在位/partial/partial），无义务段回退。**成立。**
2. **模块化**：改动仅两行删除，不新增依赖、不改分层；单文件仍远低于 20 KB（`WaterfallPage.vue` 9207 B、`WaterfallMasonry.vue` 3823 B），钩子口径 `CODE_COUNT=0`。**成立。**
3. **禁止补丁套补丁**：两处是同一事实（间距）的第二表示，本轮为**净删除**，唯一权威仍为 `tokens.waterfall.cardGapPx`；未加覆写、未留兼容层、未建补丁文件。**成立。**
4. **禁止给不存在的东西加判定**：删除后未新增任何公开面/变量/分支；同时确认没有别的死声明被遗留——`--wf-gap` 0 命中、`resetRotation` 0 命中、`maskBackgroundLight` 有 1 个真实消费者、`displaySourceRow` 有 2 个真实消费者、`refreshError` 模板与分支成对。**成立。**
5. **必须留下良好的修改空间**：删除让「间距」从三处表示（tokens 键＋两个 CSS 变量声明）收敛为两处（tokens 键＋`gapPx` 消费），后续调间距只改 `tokens.json` 一处；两文件其余键未重排，改后再动不影响 diff 可读性。**成立。**

---

## 6. 证据可复跑性说明（记录层补正 r1c／M2R2-03）

本节为事后追加，不改上文任何字节。

- `evidence/m2-r1-M2F-03-before.txt` / `m2-r1-M2F-03-after.txt` 引用的临时探针 `tests/e2e/waterfall/_tmp-m2f03-probe.spec.js` **在红绿采集后已删除**（探针只用于取 `getComputedStyle` 实测值，不进交付面）。两份文件是**历史输出**，原样复跑会因 spec 不存在而报「no tests found」；现行等价断言在 `tests/e2e/waterfall/waterfall.spec.js` 的视觉基线用例内（light 白 `.4` / dark 黑 `.4` 两支）。
- `evidence/m2-r1-M2F-05-before.txt` 里引用的 `tests/e2e/waterfall/waterfall.spec.js:218` 现为 `:231`（r1b 之前文件追加/位移所致，用例体未变；用例名 `'122 刷新失败保留旧已提交页面可用并给出错误提示'` 未变）。
- 上述两份 before 证据的**结论仍然有效**（红态＝实测值与断言相反、绿态＝实测值符合断言），不可复跑的只是「命令字面」，不是「证据事实」。
- 今后引用或复跑请以 `artifacts/B05/m2-first-review-r2.md` §3 的现行命令为准，不要直接复制 before/after 文件里的旧命令行。
