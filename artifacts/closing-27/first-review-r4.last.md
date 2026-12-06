审核完成，报告已写入 `artifacts/closing-27/first-review-r4.md`（仅写该文件，未提交 git）。

**结论：`CLOSING27_FIRST_R4: PASS`**

**F-06 复核**
- `src/server/crawl/publishing.js:9` 已无 `isImportPending = () => false` 默认值；唯一调用方 `src/server/crawl/engine.js:37` 始终传入，入口默认仅在 `engine.js:23` 保留一份。
- 直调探针独立重跑：`NO_FALLBACK: TypeError - isImportPending is not a function`，默认回退确已删除。
- 候选指纹独立复算：当前 `ec6ea81c…`（与 rem-r3 一致）；把第 9 行还原为 r4 形式得 `6857b71a…`（与 review-r4 一致），且 03:20 后 `src/tests` 只有 `publishing.js` 变动——本轮确为单行改动。

**门禁实测**
- 定向 29/29、抓取/导入联动 215/215、全量 2,765 tests / 2,764 pass / **0 fail** / 1 skipped。
- `CODE_COUNT=0`（`publishing.js=2,302 B`）。
- 四支校验器全 `PASS`；需求包 `PASS_PACKAGE_CHECKS_ONLY`；派单五项机检 `OK`。
- 最高要求五项逐条成立；另记 3 条非阻断观察项（`engine.js:23` 默认有真实调用方、原始 >20KB 清单为数据/截图、缺谓词守卫以探针留证）。