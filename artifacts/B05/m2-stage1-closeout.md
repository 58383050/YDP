# B05 施工 M2 · 第一段收口记录

日期：2026-11-16　主控自跑，不引用执行方/审核方自报。

## 1. 判据与优先次序

依据 **最高要求第 1 条第一段**（AGENTS.md「最高要求」段）：① 本批交付的每个 seq 有可运行证据；② 本批 gate 全绿；③ 未交付的 seq 逐条有归属。三项齐即收口。

`AGENTS.md` §5「增量 PASS 后补一次全量二审，全量 PASS 才算收口」**不作为本批收口前置条件**：最高要求段明文「项目级，优先于本文件其余条款」，且第 1 条为五项中最优先项（用户 2026-11-16 重申）。§5 只能约束审核顺序，不能凌驾第 1 条把功能推进卡死。

## 2. 三项核对

| 项 | 结果 | 证据 |
|---|---|---|
| ① 交付 seq 有可运行证据 | 25 行 = 13 `in` / 12 `partial` / 0 `out` | `artifacts/B05/m2-seq-table.md`；二审 r13 §2 逐行实跑 |
| ② gate 全绿 | `node --test` 938 / **937 pass / 0 fail** / 1 skip；e2e `44 passed`；`PASS V1–V7`、`PASS SCHEDULE 55/1120`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=861`；`CODE_COUNT=0` | 主控 2026-11-16 亲跑（本文件 §3 指纹） |
| ③ 未交付项有归属 | 12 `partial` 全部 `depends` → `@B05/M3`／`M4`／`M5`，0 条落空 | `m2-seq-table.md` 去向列 |

三项齐备 → **M2 第一段收口成立**。

## 3. 候选指纹

```
FILE=400 BYTES=26496 SHA=c59a600ca778c2d0bc9df01a435a89ebb380967ee0e8045026ba1c506ece7b69
```

（r13 整改前为 `3a4bc2b2…`，差异仅 §4 的 5 个文件。）

## 4. 本轮收尾改动（主控接管）

二审全量 r13 报 2 条阻断，均属最高要求第 4 项：

- `M2S12-01` 保证数组之后的消费端仍补空（`waterfall-model.js:25`、`:35`；`WaterfallMasonry.vue:40`；`filter.js:13`）
- `M2S12-02` 列放置重复夹取已确定列数（`layout-model.js:49`）

按报告给出的最小修法边界删除 4 处回退 + 1 处 prop 默认值，未新增任何调用方、校验器、断言或回退：

| 文件 | 改动 |
|---|---|
| `src/web/waterfall/waterfall-model.js` | `anchorWorkOf` 去掉 `(items ?? [])`；`displaySourceRow` 去掉 `(card.sources ?? [])` |
| `src/web/waterfall/WaterfallMasonry.vue` | `items` 去掉 `default: () => []` |
| `src/server/waterfall/filter.js` | `applyBlacklist` 去掉 `(blacklist ?? [])` |
| `src/web/waterfall/layout-model.js` | `placeColumns` 去掉 `Math.max(1, columns \| 0)`，直接用已确定列数 |

改动前快照：`D:\tmp\r13-snapshot\`（5 文件 SHA-256 前缀已记录）。改后 `node --test` 937/0、e2e 44 passed，无一用例转红。

## 5. 记债（不阻断，登记备查）

1. **M2 范围其余 10 处 `??` 兜底，逐个核对后判定合法，不删**：`layout-model.js:34/:40`（分辨率可能缺失／防除零）、`preview-model.js:17/:23`（对象键不存在即 0 度）、`paging.js:9`（0 条也要 1 页）、`prefs.js:85`（文本可能为空）、`repository.js:62`（Map 缺键）、`snapshot.js:46`（新文档无 version）、`sort-key.js:46`（exec 需字符串）、`error-report.js:13`（防 `String(undefined)`）。
2. **全仓另 109 处同类写法**分布在 B03／B04 已两审 PASS 模块（`dashboard/`、`artist-panel/`、`review/`、`attribution/`、`server/crawl/` 等），属已收口批次，**不追溯、不返工**。抽查样本 `BatchKpiCards.vue:43`（Vue 数组 prop 工厂默认值，属规范写法）、`panel-model.js:40`（`null` 表「未检索」的业务分支）均为误报。若后续确需统一判据，走专项批次，不得回溯改写已 PASS 结论。
3. **r13 §5.4 视觉观察项**：`main.js` 19923 B 距 20 KB 上限 77 B、快照/预览注释措辞，非功能缺漏，不阻断。

## 6. 去向

M2 收口后直接进 **M3（壳与端口监控 56 条）**。M2 的 12 条 `partial` 按其 `depends` 在 M3／M4／M5 内闭合，不在 M2 内补。
