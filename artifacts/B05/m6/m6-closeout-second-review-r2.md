# B05 M6 收口登记二审 r2（增量）

## §0 对象指纹

范围为二审 r1 三条缺陷涉及的 696、664、1073、672、654 五行及收口登记更新。沿用 2026-11-23 本次放宽裁定，阻断面为功能完整与模块化四子条及 20 KB。

| 对象 | 字节 | 实算 SHA-256 |
|---|---:|---|
| `artifacts/B05/fill.json` | 100858 | `C0A43D749DBC5B8CD7CC6512A12C404737233F4453D0F6201A5E254C50F34E44` |
| `artifacts/B05/m6-stage1-closeout.md` | 5421 | `CAB1B06097618AE79B91B4743E241DD809636667A2B415EC52CF0E39D2754E65` |
| `artifacts/B05/rule-table.md` | 176416 | `4D05BC040145CE38222152E607240F29B32524FA8195EBD4D1FFDDB930D892FD` |
| `artifacts/B05/m6/m6-closeout-second-review-r1.md` | 22049 | `5BC365D1F75592E8B7EC956E9AE4A60764041FE5AE405FC00DBC01F6CEDF11B8` |
| `artifacts/B05/m6/m6-closeout-first-review-r3.md` | 8381 | `C1D66ACCB73BFDF40DD8CF62EB49E6D25B8B445B903451C018565E060A50016B` |

两份账目和收口登记与一审 r3 §0 所核字节一致，一审 r3 尾行 PASS/0。

## §1 S01—S04 逐条实测

### S01 三条缺陷复核

直接解析 `fill.json.rows`，逐行与 `ledger/rules.jsonl` 及导出表比对。

| r1 缺陷 / seq | 义务段与证据 | 整改终判 |
|---|---|---|
| S-01 / 696，GM-114 | `ledger/rules.jsonl:696` 要求从图片卡片在 Windows 资源管理器中定位本地原始文件。`tests/e2e/waterfall/waterfall.spec.js:202` 匹配账中用例名，`:207` 点击卡片定位，`:209` 验进程调用一次，`:210` 至 `:212` 验 `explorer`、独立 `/select,` 参数和 `library_root` 下原始文件路径。实际端点在 `src/server/waterfall/routes.js:71`，`reveal.js:23` 调注入进程。二审 r1 §2 S-01 已实跑该用例通过，本轮核对同一锚点。 | **关闭。** 已实现，依赖空。 |
| S-02 / 664，GM-197 | `ledger/rules.jsonl:664` 分为可见附近卡片渲染，以及网络封面加载与后台相似度处理能够持续。`layout-model.test.js:39`、`paging.spec.js:101` 承载已交付的可见窗口与跨屏长图。当前卡片的封面承载仍是样式面，后续网络执行及与渲染分层归 `ledger/SCHEDULE.md:148` 的 B06-04。 | **关闭。** 整行待依赖，`depends=["@B06"]`。 |
| S-02 / 1073，RUN-07 | `ledger/rules.jsonl:1073` 依次覆盖重启保留筛选模式、恢复上次浏览附近、普通后台保位及真重排例外、网络封面与可见 DOM 分层。现值保留偏好、定位和普通保位证据，单独登记网络封面供货。`WaterfallPage.vue:308` 的完成刷新和 r1 已核的 `688-completion-refresh-race.test.js:127` 承载重排例外。 | **关闭。** 整行待依赖，`depends=["@B06"]`。 |
| S-03 / 672，GM-250 | `ledger/rules.jsonl:672` 先规定普通后台以当前作品锚保位、真重排例外，再规定手动改画师勾选或筛选回顶。`view.test.js:293` 和 `688-completion-rescroll.spec.js:34` 支持前段。`ArtistPanel.vue:406`、`:416` 的手动勾选成功后只重取侧栏，筛选或相似完成的回顶证据不能覆盖手动勾选。 | **关闭。** 整行未实现，`depends=["@B12"]`，明确与 654 同一缺口。 |
| S-03 / 654，GM-081 | `ledger/rules.jsonl:654` 要求手动改变画师范围后瀑布流从顶部显示。现值 ev 具体交代 @B12 补「勾选画师 → 瀑布流回顶」运行接线及对应义务断言，指出现有 `panel-shell.spec.js:270` 仅证侧栏读面。B12-02 有画师筛选能力回扫面，账上按未实现项记录这项后续工作。 | **关闭。** 保持未实现，`depends=["@B12"]`，补齐接线和验收责任。 |

`rule-table.md:79`、`:89`、`:97`、`:121`、`:164` 的五行与 fill 现值相符。664、1073 的部分交付与整行待依赖符合 `ledger/BATCH_PLAN.md:206` 起的口径。

### S02 计数与登记

逐条统计 `fill.json.rows` 得 `153 = 109 已实现 + 30 待依赖 + 12 未实现 + 2 不涉及`。相比二审 r1 的 `111/28/11/3`，696 从不涉及转已实现，664／1073 从已实现转待依赖，672 从已实现转未实现，654 只补承接证据，净差为 `−2/+2/+1/−1`。

`m6-stage1-closeout.md:23` 表③及 `:29` 的计数一致，`:30`、`:58` 至 `:59` 同步了三项整改及五个 seq，672 已列入 @B12 未实现清单。§5 的两处审核时态见观察。

### S03 两支校验器实跑

| 命令 | 末行 | 退出码 |
|---|---|---:|
| `node tools/verify-batch-table.mjs B05` | `PASS BATCH-TABLE B05` | 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |

前者同时输出 `统计：已实现 109 / 待依赖 30 / 不涉及 2 / 未实现 12`，与独立计数一致。

### S04 增量边界

只判上述五行与登记 §1、§2、§5，其余 148 行沿用 r1 核验。实读 `D:/tmp/fill-m6-remediate2.cjs` 的写点为这五行。`node D:/tmp/b05-fp.cjs` 实算 `FILE=671 BYTES=45585 SHA=659db9ad01e56d0952ce01eb4355d43fbeae3492cdbd3a5bedf9ebd6b81b2389`，与 r1 源码及用例候选相同，沿用 r1 模块化与体积判定。本轮执行指定校验器、指纹与账目统计，696 使用 r1 的实跑记录。

## §2 缺陷

无计数阻断。r1 的 S-01、S-02、S-03 均关闭。

## §3 观察

- `m6-stage1-closeout.md:60` 仍写一审 r3「待派」，实物 `m6/m6-closeout-first-review-r3.md:95` 已为 PASS/0。`:61` 和 `:63` 是登记的待更新审核栏及 PENDING 状态，可由主控据本报告回写。
- `fill.json` seq 1073 的 ev 将可见 DOM 段简写为「可见DOM分层已证」。现有用例证明的是可见窗口，实际网络加载与 DOM 分层仍沿该行 `@B06`。真重排例外的索引可补 r1 已核的 `688-completion-refresh-race.test.js:127`，与普通保位证据分列。
- `ledger/SCHEDULE.md:223` 至 `:224` 的 B12 接收栏仍为「无」。本次 654／672 已按缺项账明确归 @B12 执行补线和验收，后续回扫时可直接从两行检索该工作。

M6_CLOSEOUT_SECOND_REVIEW_R2: PASS/0
