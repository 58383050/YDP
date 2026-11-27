# B05 M5 方案整改 r12（一审 r11 阻断闭合：推进动作轮域 × 前提画师域泄漏）

- 对象：`artifacts/B05/m5-plan.md`。基线＝r11 后候选 **105836 B／645 行／SHA-256 `4fd6c4b7fbd86215da4230dbe18eda53d6440c4f8a06ea911eefd3ff5761c9cf`**。
- 按「前提判定 → 动作域收敛 → 断言 → 自证」顺序逐条落盘；终态 `m5-plan.md` 整文件实测 **107850 B／645 行／SHA-256 `690577b8dc5cb87ecc14625f914f97f396231d9bc9b9e34c9a81f73b25d97443`**（与本报告末行一致；方案正文口径见其末行 `M5_PLAN: PASS-READY bytes=107735 lines=644 sha256=8fd3797f…`，两口径并列防漂移）。
- 本轮只写 `artifacts/B05/m5-plan.md` 与本报告；未跑构建/测试/校验器/提交。

## 前提判定（钉定画师域）

- **改了什么**：§2.4 ①前提明写「**按画师求值**」——该 (roundId, artistId) 存在已取得成功回执的候选且该画师无进行中的历史重扫；并补约束「前提未满足的画师行不因本推进发生任何状态迁移（轮域动作须经②的画师域收敛）」。
- **落在哪**：`m5-plan.md:390`。

## 动作域收敛（画师域推进）

- **改了什么**：§2.4 ②重写——`markScanComplete(roundId, { artistId })`／`applySimilarity(roundId, { artistId })`（既有导出增**可选**画师维度参数）：传入 artistId 时 markScanComplete 只把该 (roundId, artistId) 的 candidate 转 gate_pending、applySimilarity 只发布该画师的 gate_pending 行（行级沿用既有 `crawl_work.artist_id` 过滤）；**不传参时行为与 B04 全轮契约逐字不变**（engine 常规调用点 `engine.js:169` 不变）。共享轮中其它画师的候选不转 gate_pending、其已回执行不被发布；发布判定仍唯一归 `applySimilarity`（画师过滤是同一发布判定内的行级筛选，不建第二发布器）；`closeIfIdle` 语义不变（其它画师的 candidate 残留仍计入全轮未定/待发布计数，轮不关）。
- **落在哪**：`m5-plan.md:391`（动作收敛）、`:479`（§4 crawl/gates.js 职责行）、`:526`（§5 接缝行：推进动作按 (roundId, artistId) 行级收敛）。

### 共享轮下 A 推进时 B 的行如何被排除（哪个函数、哪个过滤条件）

`gates.advancePartialRelease({roundId:R, artistId:A})` 的两步推进都带画师维度参数，行级过滤落在既有 `crawl_work.artist_id`：①`markScanComplete(R, { artistId:A })`——候选迁移的内层筛选 `release_state='candidate' AND round_id=R AND artist_id=A`，B 的候选行不在筛选集、**停在 candidate**（不被转 gate_pending）；②`applySimilarity(R, { artistId:A })`——发布判定的命中集筛选 `release_state='gate_pending' AND round_id=R AND artist_id=A`，B 的已回执行（仍 candidate 或 gate_pending）不在筛选集、**不被 released/partial_released**。两函数不传 artistId 时（engine 既有调用点）保持 B04 全轮契约逐字不变——同一导出、同一发布判定，无第二发布器；B 的 GM-325 前提（无进行中历史重扫）由 A 调用时根本不触及 B 的行而不被绕过。断言落 `m5-plan.md:585`（§6 683 共享轮变体）与 `:586`（§6 684「部分发布推进隔离」：B 状态迁移为零）。

### B 前提满足后由哪条链发布

B 经**自身既有链**发布：B 的任务继续处理 → 必要对全部成功 → 既有 `afterTask` → 既有 `markScanComplete(R)`（不传 artistId，B04 全轮契约：B 的 candidate 转 gate_pending、轮 settling）→ 既有 `applySimilarity(R)`（B 的成功回执行按既有发布判定 released，因残留如实 partial_released）——这条链是 B04 既有任务收尾路径，无 M5 新增调用；B 的重扫前提满足（无进行中历史重扫）时该链合法发布 B。A 的 S/F 单画师契约不变（`m5-plan.md:585`：S 先发布、F 不发布、整轮唯一完成仍成立）。

## 断言（第 3 步）

- **§6 683**：推进措辞改画师域（`markScanComplete(C,{artistId})`／`applySimilarity(C,{artistId})`）；新增共享轮变体——A failed_retryable 有成功回执候选、B 候选已回执成功但 B 有进行中历史重扫（前提不满足）→ A 推进只转/只发布 A 行（B 候选停 candidate、B 回执行不被发布、状态迁移为零），B 前提满足后经 B 自身链发布。
- **落在哪**：`m5-plan.md:585`。
- **§6 684**：「共享轮按画师隔离」段新增「部分发布推进隔离」子句——A 的 `advancePartialRelease({roundId:R, artistId:A})` 在 B 重扫进行中时不发布 B、B 行状态迁移为零，与成员/计数/页对隔离互补。
- **落在哪**：`m5-plan.md:586`。

## 自证（第 4 步）

- **改了什么**：§4 crawl/gates.js 职责行补「两函数增可选画师维度参数、推进路径按 (roundId, artistId) 行级收敛、不传参时全轮契约不变、不改 closeIfIdle 语义」；§5 接缝行补「推进动作按 (roundId, artistId) 行级收敛（共享轮不跨画师泄漏）」；指纹口径指针 r11→r12。
- **落在哪**：`m5-plan.md:479`（§4）、`:526`（§5）、`:644`（指纹口径段）。

## 五项要求逐条表态（每项改法逐条一句，不总括）

- **前提判定**：②③前提求值范围与动作域在同一函数边界内显式钉定，无跨域深引用；④前提是既有回执/重扫队列只读事实的按画师求值，非无调用方新增判定面；⑤前提一处定义、与动作共享同一 artistId 参数，无第二份范围表示。
- **动作域收敛**：②可选 artistId 参数落回 `markScanComplete`/`applySimilarity` 既有导出，行级过滤沿用既有 `crawl_work.artist_id` 事实，无第二发布器、无旁路；③不传参时全轮契约逐字不变（engine 常规调用点与 closeIfIdle 语义不动），无双权威；④收敛路径有具名消费方（advancePartialRelease）与 §6 683/684 双向断言，非不可达分支；⑤过滤条件一处（既有 artist_id 列），单画师 S/F 与共享轮断言同源。
- **断言**：②③④新增共享轮变体与推进隔离子句均从真实 admission＋engine＋gates 链进入，不用预置发布状态替身；⑤断言与 §2.4 契约同源，不另建夹具层。
- **自证同步**：②③④仅职责/接缝措辞对齐现契约，不新增接口；⑤供货、判定、验收指向同一收敛规则，无第二份表示。

REMEDIATION_R12: DONE bytes=107850 lines=645 sha256=690577b8dc5cb87ecc14625f914f97f396231d9bc9b9e34c9a81f73b25d97443
