# B03 账目回填 r5 一审报告

- 角色：一审（只读，与作者不同会话）
- 对象：`artifacts/B03/fill.json`（送审 sha256 `7c77e39ceadf1e005e295157e4e7b8f3b50216382b375b6e9ac29712c1f35913`，217787 B）
- 前置：已先读本人上一轮报告 `artifacts/B03/fillback-first-review-r4.md`（FAIL / 1 阻断 `B-1-r4-1`）；本轮不以上一轮或 r3 二审 PASS 替代本轮判定，候选字节已变，按新对象独立核对
- 判据：项目最高要求五项（功能完整／模块化／禁止补丁套补丁／禁止给不存在的东西加判定、校验／必须留下良好的修改空间）缺一不可；审核对原件，不以整改报告自述自洽为准

## 结论

**PASS ／ 0 阻断**

`B-1-r4-1` 已实质闭死（seq 559 改判落回「无运行期承载则未实现」），且经本人独立重扫，未发现新增同类行；撤回结论无数据残留；必核 1—8 逐项成立，抽核中不成立条数均为 0。格式、哈希、CSV 与 fill 一对一、校验器口径均无冲突。

## 阻断清单

无（0 条）。

## 非阻断观察

1. **零生产调用方符号 ≠ 缺陷。** 74 条已实现行中有 40 条所锚定模块含至少 1 个「prod_calls=0」符号，逐一归类后均非缺陷：Vue 模板绑定（174—181 的 `act` / `openMenu` / `buttonStyle` / `dotStyle` / `hoverAccount` / `viewModels` / `visibleAccounts`，如 `@click="act('normal')"`、`:style="buttonStyle(item)"`、`@contextmenu.prevent="openMenu(item)"`）；仓库方法经 `repo.x()` 消费而被计为 ref 非 call（`getFetchScope` / `countAccounts` / `listAllAccounts` / `listEvents` / `listSelection`）；纯算法由 `node --test` 驱动（`cumulativeCheckDays` / `planAfterCatchup` / `mergeArtistFolders` / `renameArtistFolder`）；工厂内部 helper。该 40 条不得读作 40 个缺陷，判为 0 缺陷。
2. **559 新增 `plan(3)` 含一处可能的越界细化（观察项，不阻断）。** 子句「检查失败仅留痕不影响主流程」在 `02_现行规则原件_已修正/` 全部 JSON 中检索 `仅留痕` / `不影响主流程` / `留痕` / `检查失败` 均 0 命中，其依据只见于 `src/server/account-health/probe-runner.js:99` 的实现注释。按重做协议 §4「原件没写的才叫选择」，该验收断言属未标 `[选择]` 的细化表述，建议后续批次登记或收敛；因 559 已改判未实现、`plan` 仅描述怎么验、不构成完成判定，且不影响本批收口判据，本轮仅列为观察项。
3. **重复 id 为既有登记。** `G-CAND-126/127/128/129/130` 各出现 2 次，系 `notes[9]` 已登记的同题双登记；派单只要求「id 集合不变」而非唯一性，经核对与基线一致，不构成格式阻断。

## 必核 1—8 逐项核对表

| 必核 | 结论 | 本人抽核量 | 不成立条数 | 核对要点（实测） |
|---|---|---|---|---|
| 1 `B-1-r4-1` 闭死 | PASS | 559 三字段逐字 + 运行期调用链全查 | 0 | `status` 已实现→**未实现**；`plan` 经程序化验证判定词 0 命中（`559 plan verdict-word free? True`），仅余三点「验」式断言；`ev` 旧文**逐字作前缀**（`ev.startswith(old)==True`，前缀位置 0）后追加 r5 说明；`notes[22]` 登记「559 为 r5 按一审 B-1-r4-1 改判」。改判有实质依据：`restoreAccount` 生产调用方恒为 1（`binding.js:268` → `identity/routes.js:56` PATCH 人工入口），`checkArchivedAccounts` / `runProbe` 生产调用方 0，全 `src/` 无 `setInterval`/cron 调度；`tests/integration/identity/repository.test.js:169-184` 为同步直接调用 `restoreAccount`，无探活、无调度、无「可靠恢复正常」检测，仅断言 `status`/`artist_id`/身份条数/`getFetchScope`。非表面改字 |
| 2 同类穷尽 | PASS | 独立重扫 50 个 `src/**/*.{js,mjs,vue}` + 全量复看 74 条已实现行 + 抽查 14 个符号 | 0 | `_r5_index.json` 抽查 14 符号 `prod_calls` **14/14 一致**（`countAccounts` 0、`getFetchScope` 0、`registerArtist` 0、`autoAssociate` 0、`checkArchivedAccounts` 0、`runProbe` 0、`restoreAccount` 1、`mergeArtistFolders` 0、`renameArtistFolder` 0、`verifyPresence` 2、`clearForArtist` 3、`writeBinding` 6、`applyArtistNames` 0、`publishPanel` 0；仅 `publishPanel` 的 `prod_refs` 因本人剥除字符串字面量差 1，不影响 call 指标，索引可信）。不带关键词先验重扫 196 行：`局部已实现` 26 / `未闭环` 3 / `移交 B` 5 命中**全部落在未实现行**；15 条带跨批注记的已实现行（56、58、72、146、543、548、556、557、562、571、578、581、585、586、593）其行内核心义务均由 seq 命名测试断言，需运行期触发者均有真实生产调用方（`verifyPresence`=2 经 `main.js:75`；`clearForArtist`=3 经 `removal.js:30`→`scanner.js:96`→`routes.js:49`；`writeBinding`=6；`applyAccountChange`=1）。**「判已实现但生产调用方为 0」新增行 0 条**；上一轮被点名的 560/579 已在未实现侧，本轮抽核覆盖 GM/G/FS/PF/DOMAIN/GENERAL/UI 各类，不只抽上轮点名者 |
| 3 `plan` 去判定化全量 | PASS | 196 行 `plan`/`ev`/`notes` 全量关键词扫描 | 0 | `plan` 命中 9 行：`判不符` 2（129/558，「本批不据此判不符」，未实现行的免责表述）、`已验收` 3（466/470/500，原件术语「已验收低频来源」，域名词，未实现行）、`未验收` 3（479/484/498，域状态「账号未验收」）、`伪报完成` 1（578，`plan(3)` 内的验收断言「不伪报完成」）——均非与 `status` 相反或重复的完成判定。`ev` 命中 34 行：`未闭环` 3 / `移交 B` 5 / `局部已实现` 26 全在未实现行；`已实现` 30 处中落在已实现行的仅 58（逐字引原件「旧程序没有因此自动视为已实现」）。`notes` 命中为计数快照与历史登记，非行级判定。**与 status 冲突的判定词 0 条** |
| 4 已实现 74 条对原件全部义务 | PASS | 抽核 43 条（另全量读 48 条 `plan`/`ev`/`loc`） | 0 | 逐条回 `G_CURRENT_EFFECTIVE_CLEAN.json`（index=seq-1）、`GM_F01.json`（537—564）、`GM_F02.json`（565—593）核原文全部义务：145（停用隐藏+1/2/4 探活档位+恢复后同一账号重现+不额外提示）、146（1/2/4/4/4 永久重复非指数）、148/150/151/154/156/157/162/163/165/167/168/171/174/175/180/183（探活与 SourceButtons 三态色值 #A54438 / #66509B / 2px）、537/541/543（人工绑定优先、Y>D>P、绑新账号自动纳入抓取）、565（多文件夹安全合并+改名+编号/页码/格式+失败不丢图）、566/567/568/569/570/571/572/573/574/575/577/578/581/584/585/586/593（改名、展示、移除、收录、扫描时机、路径不可访问、迁移保留、终止单画师任务、启动/手动刷新统一核查、后台不阻塞、改名保留编号格式内容）等，均落到完整义务集。重点抽「有局部锚点、整条未完成」型，**未发现新增实例**；559/560/561 组内（GM-238/239/240）义务含「**自动**取消归档」「**定期低频检查**」「自动全量补扫」，559 已按必核 1 改判，560/579 仍在未实现侧 |
| 5 CSV 与 fill 一对一 | PASS | 43 个已勾行逐行比对 | 0 | 应勾 41（fill 判已实现的 G-CAND）/ 实勾 41 / **多勾 0 / 少勾 0**；另 2 行 `REQ-D019-2`、`REQ-D019-3` 为后发需求、不属 G-CAND 对应关系；CSV 中 `GM-` 行 0 条，故 559 改判对矩阵零影响。CSV 状态分布：已实现/已验收 43、未设计/未实现/未验收 512 |
| 6 撤回兑现 | PASS | 全库检索 rows + notes | 0 | `漏网` / `追加漏网` / `无漏网` / `全部同类` / `已穷尽` / `穷尽` 在 rows 与 notes 均 **0 命中**；`0 行` 仅在 558 `plan` 出现一次，为无关域措辞（「本批不据此判不符」）。r4 §5.3「366 行 0 行追加漏网」结论无数据残留 |
| 7 格式 | PASS | 全量字节/结构校验 | 0 | fill.json：196 行、已实现 74 / 未实现 122、23 条 notes、BOM=False、CR=0（纯 LF）、尾换行存在、非 2 倍数缩进行 0，`json.dumps(d, ensure_ascii=False, indent=2)+"\n"` 往返**逐字节一致**；`id` 集合 196 条与 `fe85da8`、`dacec4e` 两快照比对 `ids_equal_current True`（集合未变）。CSV：556 行 × 10 列、BOM=True、CRLF=556、裸 LF=0、双引号 0、表头 10 列、非 10 列行 0、555 数据行 + 尾空行、无 ASCII 逗号 |
| 8 报告自洽 | PASS | 4 个校验器实跑 + 读 `verify-batch-table.mjs:111-118` | 0 | 表面冲突项「统计：未实现 196」的 `stat` 取自 `parsed`（**原始批次表 CSV**，其 196 行仍全部未实现），非 fill.json，二者是不同对象，无口径冲突；T5/T6/T7 对 fill.json 独立校验全 PASS（`196 键全部命中`）。本人实跑：`verify-batch-plan` → `PASS V1–V7`；`verify-schedule` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`（含 S5、S6）；`verify-batch-table B03` → `PASS BATCH-TABLE B03`；`verify-readers` → `PASS ZERO-READER keys=443` |

## 哈希核对（本人实算，与派单送审值一致）

```
7c77e39ceadf1e005e295157e4e7b8f3b50216382b375b6e9ac29712c1f35913  artifacts/B03/fill.json (217787 B)
840541dd1c81973c0ef8aebfdf1e6e4bae112f59d0f3ade6bb653ee96e9802ab  artifacts/acceptance/G_需求到新实现_验收矩阵.csv (225366 B)
```

应未改项基线核对：`SCHEDULE.md` `23bfaaa6…`、`README.md` `863c3f87…`、`verify-schedule.mjs` `b19d357c…` 与 r3/r4 基线逐字节一致；CSV 本轮未改（`840541dd1c81…`）。整改报告 `artifacts/B03/fillback-fix-report-r5.md` 实算 sha256 `aacc915c8d59f555eda4fd4441f088926f3c11acf881f8094b287e3c4dab0531`（49833 B），§2.3 所引 559 改前 210 字 `ev` 与本轮 `ev` 前缀逐字相符。

---

**结论重申：PASS，0 阻断。** 五项最高要求在本批账目回填范围内同时成立：功能完整（74/122 口径与勾选表 41/41 一致、原件义务抽核 43 条 0 不成立）、模块化（领域逻辑经 `node --test` 驱动、可脱离 UI）、禁止补丁套补丁（559 改判落回既有 `status` 单一承载，未新增旁路文件）、禁止给不存在的东西加判定（0 生产调用方的完成判定已清除，零读者键 443 由 `verify-readers` 拦住）、良好修改空间（单一事实只由 `status` 表示、`plan` 去判定化、id 集合不变）。可进入二审候选。