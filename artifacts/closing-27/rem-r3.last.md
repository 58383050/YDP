F-06 已闭合，报告写入 `artifacts/closing-27/rem-r3.md`，未提交 git。

**改动**
- `src/server/crawl/publishing.js:9`：删除 `isImportPending = () => false` 默认回退，改为必须由调用方注入。
- 默认谓词唯一保留在 `src/server/crawl/engine.js:23`，`engine.js:37` 继续注入给发布编排；`engine.js:233、251` 消费同一谓词，未改动。
- 直调探针复现：省略谓词时抛 `TypeError: isImportPending is not a function`，确认无隐藏回退。引擎缺省点仍被 `1048-crawl-failure-provider.test.js:41` 与 startup fixture 的真实调用覆盖。

**门禁**
- 全量 `node --test --test-concurrency=1`：exit 0，2765 tests / 2764 pass / 0 fail / 1 skipped。
- 定向回归：29/29 pass（含 1098 发布资格、784 导入暂停、1048 失败回队）。
- `CODE_COUNT=0`；`publishing.js=2,302 B`、`engine.js=17,688 B`、`repository.js=18,782 B`。
- `verify-batch-plan` PASS V1–V7；`verify-schedule` PASS；`verify-batch-table B02` PASS；`verify-readers` PASS `ZERO-READER keys=1972`；需求包核查 PASS。
- 候选清单指纹 `ec6ea81c…3070`；用同算法还原 r4 版本得到 `6857b71a…ede7`，证明其余 10 个文件与 r4 逐字节一致，仅 `publishing.js` 变更。

报告末尾已按最高要求第 2—5 项逐条自证。