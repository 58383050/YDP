# B05 M5 施工 b751 · DPY 历史标记点 751—761 ＋ RUN-02

## 结论

12 条 seq（751—761、1068）全部已实现：既有实现满足规则原文，本轮补齐缺口断言（7 件 10 条用例），
红态 7/7 变异可复现、恢复零漂移，绿态与全量 gate 全绿。1068 的两条 e2e 既有证据本轮禁跑，按 Q7 记「过闸未证」。


## §1 盘点

盘点批量取证落档：`artifacts/B05/m5/build/b751-inventory.txt`（20 件 / 27 条用例，一次批量读取）。
命令：`rg -n "^test\(" tests/unit/dpy tests/integration/dpy tests/unit/waterfall tests/integration/waterfall tests/unit/web` ＋ 一次 node 批量读（不逐件单读）。

**与派单前提的差异（据实登记）**：派单写「760、761 无前缀用例，必须新建」，实测两者均已存在
（`tests/unit/dpy/760-account-gate.test.js`、`tests/unit/dpy/761-platform-complete.test.js`）。
故 760／761 按「补缺口」处理，未重复新建同义文件。

| seq | 规则要点 | 已有用例 | 义务段覆盖 | 缺口 |
|---|---|---|---|---|
| 751 | GM-013 新绑定平台不自动标记 | `751-marker-boundary` | 边界定位/同日已看的纯函数 | 新平台无 marker ⇒ 不隐藏、不写 marker（端到端） |
| 752 | GM-040 右键明确设置；绝不凭滚动修改 | `752-dpy-model`、`752-route-provider-unavailable` | 锚点入参校验、提供方缺失 503 零落账 | 「不凭滚动改标记」反证：marker 唯一写面 |
| 753 | GM-045 各自独立、成功保留、失败可重试 | `753-mark-targets`、`753-multi-artist-retry` | 逐 target 成败、部分成功不回滚、重试只补失败 | 无 |
| 754 | GM-046 确认前置；不构造撤销 | `754-confirm-gate`、`754-confirm-single-gate`、`754-dpy-client-boundary` | 未确认 400 且零写、编排不复判、客户端分界 | 「不额外构造撤销机制」：无撤销端点/入口 |
| 755 | GM-092 补扫候选不被原边界漏掉 | `755-marker-filter`、`boundary-filter`、`crawl/755-rescan-origin` | 边界筛选语义、recovery 突破边界 | 无（候选来源属 @B04 供货面） |
| 756 | GM-093 可突破下载/历史边界，不破硬准入 | `756-recovery-filter`(2)、`756-recovery-break` | 突破两谓词、硬准入不突破、只读公开投影 | 无 |
| 757 | GM-121 更新后不即时强过滤已有图 | `757-no-refresh` | mark 期间不重建视图（viewCalls=0） | 无 |
| 758 | GM-122 重启恢复未完成计算 | `758-resume-arbitration`(5) | resume 仲裁、续跑结算、启动链调用、目标不复制账号全集 | 无 |
| 759 | GM-123 新请求与旧计算协调，防旧覆盖新 | `759-newer-wins`、`759-retry-newer-wins` | 决定序更大即应用、重试继承源序、旧重试不覆盖新 marker | 无 |
| 760 | GM-184 同画师同平台多账号共用一套标记 | `760-account-gate` | 全账号成功门槛纯函数 | 「共用一套」：边界只算一次、marker 仅一行 |
| 761 | GM-185 全账号成功才算平台完成 | `761-platform-complete` | 缺一成功即不写该平台 marker | 全成功正例＋失败账号明细 |
| 1068 | RUN-02 四句 | `688-completion-rescroll.spec`(e2e)、`1068-keep-position.spec`(e2e)、`1068-out-of-scope`、`1068-selection-wiring`(2) | ①整轮结束统一重排不保位、②普通后台更新保位、范围判据 | ③重排与完成合并一条通知、④部分成功不得宣称整轮完成 |

Q7 口径：1068 的 ①② 现有证据是 e2e spec 文件（本轮禁跑 e2e），按「过闸未证」记——机检/文件存在不等于功能已证。


## §2 施工

本轮**零实现改动**：12 条 seq（751—761、1068）的既有实现已满足 §3 规则原文，缺口全在断言面。
故按「用例（红）→实现（绿）」只补用例；红态由受控变异取证（不改基线、跑完即按原字节恢复并复核哈希）。

### §2.1 新增用例（7 件 / 10 条）

| seq | 用例文件 | 用例 | 覆盖原文义务段 |
|---|---|---|---|
| 751 | `tests/unit/dpy/751-new-platform-no-auto-mark.test.js` | 2 | 新绑定平台无 marker ⇒ 全部保留、读视图不写 marker；对照：同平台有 marker 时按边界隐藏 |
| 752 | `tests/unit/dpy/752-scroll-never-marks.test.js` | 1 | 写面只有 `POST /api/waterfall/dpy/mark`；`INSERT INTO dpy_marker` 全仓唯一（`dpy/repository.js:97`）；筛选路径不写 marker |
| 754 | `tests/unit/dpy/754-no-undo-surface.test.js` | 1 | 端点集合＝{`/api/waterfall/dpy/mark`}；编排导出＝{`mark`,`resume`}，无撤销面 |
| 760 | `tests/unit/dpy/760-shared-marker.test.js` | 1 | 单账号 vs 三账号：`pagesOf`（边界计算）调用次数相同；`listMarkers` 仅 1 行 |
| 761 | `tests/unit/dpy/761-all-accounts-complete.test.js` | 2 | 全成功 ⇒ `completed` ＋ marker 1 行；缺 u2 ⇒ `partial`、`failedAccountUids=['u2']`、零 marker |
| 1068 | `tests/unit/waterfall/1068-merge-notify.test.js` | 2 | 重排⇒单条通知（`reordered=true`＋`completedSeq` 同一载荷）；未重排⇒仅完成通知 |
| 1068 | `tests/unit/similarity/1068-partial-not-complete.test.js` | 1 | 相关轮未结算 ⇒ 无 `similarity-complete`、轮仍 `running`；结算后 `completed` 且只通知一次 |

### §2.2 红态（受控变异，原始输出 `b751-red-mutants.txt`）

```text
$ node D:/tmp/b751-mutants.cjs      # 逐条施加变异 → 跑对应用例 → 立即按原字节恢复
751 exit=1 ℹ pass 1 | ℹ fail 1        # if (!marker) return true → return false
752 exit=1 ℹ pass 0 | ℹ fail 1        # 在 filter.js 注入 INSERT INTO dpy_marker 字样
754 exit=1 ℹ pass 0 | ℹ fail 1        # 路由表新增 /api/waterfall/dpy/undo
760 exit=1 ℹ pass 0 | ℹ fail 1        # 边界按账号逐个重算
761 exit=1 ℹ pass 1 | ℹ fail 1        # allAccountsSucceeded → some(ok)
1068a exit=1 ℹ pass 1 | ℹ fail 1      # 重排时另发第二条通知
1068b exit=1 ℹ pass 0 | ℹ fail 1      # runner 去掉 roundSettledOf 门槛
--- 恢复后哈希 ---
src/server/waterfall/filter.js SAME F59B1C81686BCBF5
src/server/dpy/routes.js SAME 7BE39F5453106A3A
src/server/dpy/computation.js SAME F82BC90375F61866
src/web/waterfall/similarity-session.js SAME E9D72EA126826A34
src/server/similarity/runner.js SAME 5F6A1A88BF725D98
```

7/7 变异均使对应用例转红，恢复后 5 个被变异文件哈希逐字节回到基线（`SAME`）。

### §2.3 绿态（未变异，同命令）

```text
$ node --test --test-timeout=60000 <上述 7 件>
✔ 751 新绑定平台无 marker：历史作品全部保留，且不自动产生标记
✔ 751 对照：同平台 marker 生效时早于边界的作品被隐藏
✔ 752 标记写入只有右键确认入口：路由仅 mark 一条，视图侧不写 marker
✔ 754 不额外构造撤销机制：端点与编排都只有 mark／resume
✔ 760 同画师同平台多账号共用一套标记：边界计算次数与账号数无关，marker 只一行
✔ 761 全部已绑定账号成功才写 marker，且只写一行
✔ 761 缺一账号成功即不完成：不写 marker，状态 partial 且报出失败账号
✔ 1068 部分成功先发布不得宣称整轮完成
✔ 1068 真重排：重排事实与完成合并为同一条通知，不另发重排通知
✔ 1068 未重排：只有完成通知，载荷 reordered=false
ℹ tests 10  pass 10  fail 0
```

原始输出：`artifacts/B05/m5/build/b751-red-new-tests.txt`（绿）／`b751-red-mutants.txt`（红）。

### §2.4 逐 seq 对照表（实现位置｜用例｜状态）

| seq | 实现位置 | 用例 | 状态 |
|---|---|---|---|
| 751 | `src/server/dpy/marker.js:7` `boundaryOf`／`filter.js:55` `applyBoundary` | `751-marker-boundary`、`751-new-platform-no-auto-mark` | 已实现 |
| 752 | `src/server/dpy/routes.js:13` 唯一写面；`dpy/repository.js:97` 唯一 marker 写点 | `752-dpy-model`、`752-route-provider-unavailable`、`752-scroll-never-marks` | 已实现 |
| 753 | `src/server/dpy/computation.js:18` `executeTarget` | `753-mark-targets`、`753-multi-artist-retry` | 已实现 |
| 754 | `src/server/dpy/routes.js:8` 确认门槛；`computation.js:78` 不复判 | `754-confirm-gate`、`754-confirm-single-gate`、`754-dpy-client-boundary`、`754-no-undo-surface` | 已实现 |
| 755 | `src/server/waterfall/filter.js:55` `applyBoundary` | `755-marker-filter`、`boundary-filter`、`crawl/755-rescan-origin` | 已实现 |
| 756 | `src/server/waterfall/filter.js:35/42/47` | `756-recovery-filter`(2)、`756-recovery-break` | 已实现 |
| 757 | `src/server/dpy/computation.js:78` `mark` 不触发视图重建 | `757-no-refresh` | 已实现 |
| 758 | `src/server/dpy/computation.js:111` `resume`；`dpy/repository.js:82` `arbitrate` | `758-resume-arbitration`(5) | 已实现 |
| 759 | `src/server/dpy/marker.js:19` `shouldApplyComputation`；`dpy/repository.js:15` 继承源序 | `759-newer-wins`、`759-retry-newer-wins` | 已实现 |
| 760 | `src/server/dpy/computation.js:63` `expandTargets`（平台去重）＋`repository.js:97` 主键 (artist,platform) | `760-account-gate`、`760-shared-marker` | 已实现 |
| 761 | `src/server/dpy/computation.js:46` `allAccountsSucceeded` 门槛 | `761-platform-complete`、`761-all-accounts-complete` | 已实现 |
| 1068 | `src/server/similarity/runner.js:84/121/142`；`src/web/waterfall/similarity-session.js:203` | `1068-merge-notify`、`1068-partial-not-complete`、`1068-out-of-scope`、`1068-selection-wiring`(2)、`688-completion-rescroll.spec`、`1068-keep-position.spec` | 已实现（①② 的 e2e 本轮禁跑，按 Q7 记「过闸未证」） |

fill.json row47（DPY 重访 → @B05/M5）可回填的证据行：751＝`src/server/dpy/marker.js:7`＋`tests/unit/dpy/751-new-platform-no-auto-mark.test.js`；
761＝`src/server/dpy/computation.js:46`＋`tests/unit/dpy/761-all-accounts-complete.test.js`。

### §2.5 四子条自证（逐条一行）

- 依赖接口不依赖实现：新增用例只 import 既有导出（`marker.js`／`computation.js`／`repository.js`／`routes.js`／`filter.js`／`similarity-session.js`／`runner.js`），无深引用内部路径或内部字段读写。
- 单一职责：本轮未新增模块与导出，仅给既有导出补断言；每个文件的输出仍只归属一个问题（`marker.js`＝DPY 纯判定，`filter.js`＝筛选谓词，`runner.js`＝轮次编排）。
- 组合优先于继承：未新增 `extends`，未新增类；用例全部经构造参数注入（`createDpyComputation({...})`、`createSimilarityRunner({...})`）。
- 状态纪律：未新增全局／模块级可变状态；`dpy_marker` 唯一写点仍为 `dpy/repository.js:97`，`similarity-session.js` 的会话态沿用既有 `@state-holder` 登记。


## §出口 出口自证

1. **全量 node --test**（`node --test --test-timeout=60000`，原始输出 `b751-full-suite.txt`）：
   `tests 1450 / pass 1449 / fail 0 / cancelled 0 / skipped 1 / todo 0 / duration_ms 32775.7042`，exit 0。
2. **单文件体积**：钩子扩展名（.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html）
   `(Get-ChildItem src,tests -Recurse -File).Length > 20000` count＝**0**
   （全目录 count＝2，仅 `src/server/pinyin-table.json` 266,981 B、`src/server/tag-cn.json` 388,749 B 两个数据 JSON，
   不属钩子扩展名清单，与 2026-11-04 定的 20 KB 机检口径一致）。
3. **四校验器末行**：
```text
node tools/verify-batch-plan.mjs       -> PASS V1–V7
node tools/verify-schedule.mjs         -> PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B05  -> PASS BATCH-TABLE B05
node tools/verify-readers.mjs          -> PASS ZERO-READER keys=1214
```
4. **归属快照**：`node tools/export-contract.mjs --out D:/tmp/b751-contract/contract.json --seqs 751-761,1068`
   末行 `SNAPSHOT modules=265 seq=34/12 missing=0 state=0`；落盘路径 `D:/tmp/b751-contract/contract.json`（127,357 B）。
5. **逐 seq 对照表**：见 §2.4（12 条全「已实现」，751/761 已给出 row47 回填证据行）。

**本轮没有做的事**：未改任何 `src/` 文件（受控变异仅临时写、逐字节恢复并复核 SAME）；未跑 e2e
（`688-completion-rescroll.spec`／`1068-keep-position.spec` 两条 1068 证据按 Q7 记「过闸未证」）；未动 `src/server/wiring/**`。

B05_M5_BUILD_751: DONE 12 / PARTIAL 0
