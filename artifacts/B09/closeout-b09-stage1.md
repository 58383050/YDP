# B09 批次第一段收口（seq 522—526）

## 范围与 seq 清单
- 批次 B09，seq 522—526 共 5 行：522=G-CAND-543（派单简写 G543）、523=G-CAND-544、524=G-CAND-545、525=G-CAND-546、526=G-CAND-547。
- 账目载体：`artifacts/B09/fill.json`（5 行，status 全 `已实现`）；`artifacts/acceptance/` 勾选表终态不在本单判定，按最高要求 1 第二段统一执行。
- 产品面范围：`src/server/misc-search/**`、`src/web/misc-search/**`、`tests/**/misc-search/**`、`tests/unit/web/525-*`，及整改单正文授权的 `src/web/artist-panel/ArtistPanel.vue` 等单文件。

## 产品面结论
- 一审 r21：`B09_BUILD_REVIEW: PASS 7 / FAIL 0`（`artifacts/B09/review/B09-build-first-r21.md`）。
- 二审全量 r11：`B09_BUILD_REVIEW_SECOND: PASS 23 / FAIL 1`（`B09-build-second-r11.md`，唯一阻断 N22）。
- 二审增量 r12／r13：`B09_BUILD_REVIEW_SECOND: PASS 0 / FAIL 1`，两轮均只判 N22。
- N01—N21、N23、N24 已闭合；N22 对象为整改报告入口清单及其脚本输出，不落在产品代码，按主控裁定记记录层挂账。

## gate 实数
- B09 定向：`rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'`＋`rg --files tests/unit/web -g '52[2-6]-*.test.js'` → `node --test --test-timeout=60000 @a @b`；`tests 168 / pass 168 / fail 0 / skipped 0`，末行 `duration_ms 2768.3173`，EXIT=0。
- B03 侧栏回归：`rg --files tests/unit/web -g '*artist*.test.js' -g '*panel*.test.js' -g '525-*.test.js' -g '526-*.test.js' -g 'store.test.js'` → `node --test --test-timeout=60000 @f`；`tests 65 / pass 65 / fail 0 / skipped 0`，末行 `duration_ms 1165.4049`，EXIT=0。
- 全量：`node --test --test-timeout=60000`；`tests 1601 / pass 1600 / fail 0 / cancelled 0 / skipped 1`，末行 `duration_ms 37095.9891`，EXIT=0。首跑曾在下载域 `1066-streaming-transfer` 出现 1 例并行干扰失败，单文件复跑 6/6、全量复跑 0 fail。
- 体积：`Get-ChildItem src,tests -Recurse -File` 按 11 扩展名过滤；`SCANNED=741 CODE_COUNT=0 MAX=19992`。
- 四校验器：`node tools/verify-batch-plan.mjs` → `PASS V1–V7`；`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`node tools/verify-batch-table.mjs B09` → `T1—T7 PASS`，`统计：（待填）5`，末行 `PASS BATCH-TABLE B09`（fill.json 落地前为 `SKIP T6 无 fill.json`）；`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1331`。
- 快照：`node tools/export-contract.mjs --out D:/tmp/b09-closeout-contract.json --seqs 522-526` → `SNAPSHOT modules=288 seq=71/5 missing=0 state=1`。

## 挂账清单
- N22（记录层，1 条）：入口清单三轮未能与组件真实调用逐行一致；已撤回 `entry-table-r19.mjs`、`entry-table-r19.out.txt`、`entry-table-r22.mjs`、`entry-table-r22.txt`，整改报告保留，两版载体标注「已作废、不再维护」；不影响产品面判定。
  - 追认记录：追认日 2026-11-24；追认人＝用户；追认口径＝「就当 PASS」。N22 记录层挂账 1 条成立，不计入批次收口条件，不再重跑二审。
  - 载体终态：已撤回资产为上述四个 r19／r22 文件；当前遗留载体 `artifacts/B09/build/entry-table-r14.md`（2,921 B，首行 `# B09 r14 侧栏检索入口全表`）于 2026-11-24 删除，与 r19／r22 同性质。删除后 `artifacts/B09/build/` 下无 `entry-table-*` 载体，整改报告仅保留历史正文并加作废标注。
- O1：r8 审核资产历史污染，已在 r11 复核（资产清单开始／结束一致、未再写入）；本轮未写任何审核资产。
- `fill.json` 回填：5/5 完成，id 与账本 `G-CAND-543…547` 对齐；`verify-batch-table` T6／T7 PASS。`rule-table.md` 状态列仍为「（待填）」，因本单只写 fill.json，不改批次表。

STAGE1_CLOSEOUT: B09 PASS（用户 2026-11-24 追认：N22 记录层挂账 1，不计入批次收口条件）
