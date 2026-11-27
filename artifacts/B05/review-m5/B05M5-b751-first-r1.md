# B05 M5 b751 一审 r1（全量）· DPY 751—761 ＋ RUN-02

## §0 审核对象与指纹

- 派单 `D:/tmp/b05build751.md` sha256 `646a4f020ec87cfc…24688d76`、续跑单 `D:/tmp/b05build751b.md` sha256 `fc190b34…`——均实读核对。
- 交付面 9 件逐件实算 sha256 与字节，全部与派单指纹一致（`report-b751.md` 12345 B／`b751-inventory.txt` 3922 B／7 件用例 915—2353 B）。
- 判据：①功能完整＋②模块化四子条（用户 2026-11-23 放宽裁定）；最高要求 3—5 与记录层微瑕记挂账，不计 FAIL。本报告全部行号均为本轮实读（逐行编号核对）。

## §1 Z1 逐 seq 对照原文（12 条，判据回原件）

11 条 GM 原文与 `GM_F10.json` 逐字一致、RUN-02 与 `DOMAIN_LOCKED.json` 逐字一致（node 批量解析原件实读核对）。

| seq | 义务段→断言承载 | 实现位置（实读） | 判定 |
|---|---|---|---|
| 751 | GM-013：新平台无 marker ⇒ 全部保留且不写 marker（`751-new-platform-no-auto-mark` 2 断言）＋对照组（marker 生效隐藏）证明非恒真 | `src/server/dpy/marker.js:7` `boundaryOf`、`src/server/waterfall/filter.js:55` `applyBoundary`，`:58` 无 marker 即保留 | ✓ |
| 752 | GM-040：写面普查——路由仅 `POST /api/waterfall/dpy/mark`、`repository.js` 唯一 `INSERT INTO dpy_marker`、`filter.js` 零写（`752-scroll-never-marks`）；确认门槛＋滚动侧零写由既有 `754-confirm-gate`／`752-route-provider-unavailable`／`752-dpy-model` 承载 | `src/server/dpy/routes.js:13`（唯一路由）、`src/server/dpy/repository.js:97`（唯一写点） | ✓（右键链路 e2e 见 G3） |
| 753 | GM-045：逐 target 成败、部分成功不回滚、重试只补失败（`753-mark-targets`＋`753-multi-artist-retry`） | `src/server/dpy/computation.js:18` `executeTarget`（`:52` partial/failed 不写 marker、不整体回滚） | ✓ |
| 754 | GM-046：未确认 400 零写（`754-confirm-gate`／`754-confirm-single-gate`）＋本轮新增无撤销面断言：路由表与编排导出均为 `{mark,resume}`（`754-no-undo-surface`） | 确认门槛实际在 `src/server/dpy/routes.js:15`（报告写 `:8`，指针偏差→G1）；编排 `computation.js:78` 不复判 | ✓ |
| 755 | GM-092：补回作品经恢复轮进入候选且不因 DPY 边界漏掉（`crawl/755-rescan-origin`＋`755-marker-filter`＋`boundary-filter` 755 断言） | `src/server/waterfall/filter.js:55` `applyBoundary`＋recovery 突破（`:63`） | ✓ |
| 756 | GM-093：合格补回突破下载/历史边界、已成功与 `gate_pending` 不突破（`756-recovery-filter` 实跑 HTTP 断言 `items=[wRecovery,wNew]`） | `src/server/waterfall/filter.js:35/42/47` | ✓ |
| 757 | GM-121：mark 期间 viewCalls=0 不重建视图（`757-no-refresh`） | `src/server/dpy/computation.js:78` `mark`（无视图调用） | ✓ |
| 758 | GM-122：resume 仲裁、续跑结算、启动链 `dpyFoundation.computation.resume()`（`758-resume-arbitration` 5 断言，含 RESUME_CALLER） | `src/server/dpy/computation.js:111` `resume`、`src/server/dpy/repository.js:82` `arbitrate` | ✓ |
| 759 | GM-123：决定序更大才应用、重试继承源序、旧重试不覆盖新 marker（`759-newer-wins`＋`759-retry-newer-wins`） | `src/server/dpy/marker.js:19` `shouldApplyComputation`、`repository.js:19` 继承源序（报告写 `:15`，指针偏差→G1） | ✓ |
| 760 | GM-184：边界计算次数与账号数无关、marker 只一行（本轮新增 `760-shared-marker`） | `src/server/dpy/computation.js:63` `expandTargets` 平台去重、`repository.js:97` 主键 `(artist_id, platform)` | ✓ |
| 761 | GM-185：全账号成功才算完成（本轮新增 `761-all-accounts-complete`：全成功→completed＋marker 1 行；缺 u2→partial＋failedAccountUids＋零 marker） | `src/server/dpy/computation.js:46` `allAccountsSucceeded` | ✓ |
| 1068 | RUN-02 四句：②合并/仅完成通知（本轮 `1068-merge-notify` 2 断言）＋④部分成功不宣称完成（本轮 `1068-partial-not-complete`）已证；①整轮结束才重排不保位、③普通更新保位＝e2e spec 断言（`688-completion-rescroll.spec`／`1068-keep-position.spec`），本轮禁跑 e2e，按 Q7 记「过闸未证」——报告如实标注 | `src/server/similarity/runner.js:84` `reorderedBy`、`:121` 结算门槛、`:142` 单条完成通知；`src/web/waterfall/similarity-session.js:203` 通知载荷 | ✓（①③ 过闸未证→G4） |

12 条全部「已实现」判定成立：义务段均有断言承载，实现位置语义相符；两处行指针偏差为记录层微瑕（G1），不影响证据真实性。

## §2 Z2 模块化四子条（新用例与消费面）

- **依赖接口不依赖实现**：7 件新用例 import 面仅既有公开导出（`filter.applyBoundary`、`routes.createDpyRoutes`、`computation.createDpyComputation`、`repository.createDpyRepository`、`db.migrate`、similarity 三工厂、`similarity-session.createSimilaritySession`）；760/761 的多账号事实全部走注入（`identityRepo.listAccounts/listSelection`＋`accountBoundaryOf`），不深引用 B03/B06 内部路径；1068 断言只认 `publish` 事件契约（`kind/roundId/reordered/completedSeq`）与 stores 公开 `view.getLatestRound` 读面，与既有 `676-*` 用例同形。✓
- **单一职责**：本轮零实现改动、零新增导出；每件新用例只承载单条义务段（751 不自动标记、752 写面普查、754 无撤销面、760 共用一套、761 全账号门槛、1068 两句各一件）。✓
- **组合优先于继承**：7 件用例与被测面均无 `extends`／类；全部经构造参数注入。✓
- **状态纪律**：7 件新用例无模块级可变状态（全部状态在函数作用域内）；`src/` 零改动即零新增持有者。报告 §2.5 称 `similarity-session.js`「沿用既有 @state-holder 登记」——实读全仓 `rg "@state-holder"` 零命中，该文件会话态登记实际载体是 M5 计划 `artifacts/B05/m5/r9-reconstructed.md` §3/模块表（属 675—689 已收束轮交付，非本轮新增），按放宽裁定记挂账 G2，不阻断。✓
- **20 KB**：7 件新用例最大 2353 B；本人复跑钩子扩展名机检 count=0。✓

## §3 Z3 红态复现真实性（抽查全部 7 个变异点）

实读 `D:/tmp/b751-mutants.cjs`：7 个变异锚点全部真实存在（谓词分支 `if (!marker) return true`、写面文本、路由表字面量、边界重算调用、`allAccountsSucceeded` 门槛、通知条数、结算门槛 `!settle ||`）；每条变异后 `spawnSync node --test <单件>`，`finally` 按原字节恢复并 sha256 复核。

实读 `D:/tmp/b05build751b.err`：7/7 `exit=1` 且对应用例 `fail≥1`；恢复后 5 个被变异文件哈希全 `SAME`（`F59B1C81…`／`7BE39F54…`／`F82BC903…`／`E9D72EA1…`／`5F6A1A88…`）。绿态原始输出 `b751-red-new-tests.txt` 10/10 pass。判定：红态由断言承载，非夹具巧合——每个变异分别打中被测义务段的实现分支。✓

## §4 Z4 证据核（抽查 ≥4，实读 12 处）

实读相符：751（`marker.js:7`＋`filter.js:55`）、752（`repository.js:97` 唯一 INSERT）、753（`computation.js:18`）、756（`filter.js:35/42/47`）、757（`computation.js:78`）、758（`computation.js:111`＋`repository.js:82`）、760（`computation.js:63`＋主键）、761（`computation.js:46`）、1068（`runner.js:84/121/142`＋`session.js:203`）。
偏差两处：754 报告写 `routes.js:8`（实为空行，确认门槛在 `:15`）；759 报告写 `repository.js:15`（函数起始行，继承源序核心在 `:19`）。→ 挂账 G1。

「过闸未证」核对：1068 两条 e2e（`688-completion-rescroll.spec`／`1068-keep-position.spec`）报告如实标注未跑，未当作已证 ✓；752 的右键菜单链路旁证 `tests/e2e/waterfall/dpy.spec.js:26`（`menu-mark-dpy` 点击链）同为 e2e 过闸未证，报告未点名 → 挂账 G3（义务段本身已由路由唯一写面＋确认门槛断言承载）。

## §5 Z5 出口自证复核

- `node --test`：报告记 1450/1449/0 fail/1 skip，与主控实跑一致；四校验器末行全 PASS（主控实跑）；CODE_COUNT=0 本人复跑（钩子扩展名 count=0，仅两个 .json 数据表超限，不在钩子清单）。
- 归属快照 `D:/tmp/b751-contract/contract.json` 存在，127,357 B，`SNAPSHOT modules=265 seq=34/12 missing=0`（日志实读）。
- 回填引用：`artifacts/B05/fill.json` row47（G-CAND-52）`ev` 实读含「DPY 重访（751/761）→ @B05/M5」；报告已给出 751/761 可回填证据行。✓
- 盘点前提差异：派单称「760、761 无前缀用例必须新建」，实测两件已存在（2026-11-20 前缀文件）；报告据实登记并按补缺口处理，避免同义重复文件（符合第 3 项）。✓

## §6 Z6 挂账清单（按 2026-11-23 放宽裁定，不阻断）

| # | 位置 | 事实 | 建议 |
|---|---|---|---|
| G1 | `report-b751.md` §2.4 行 754/759 | 754 指针 `routes.js:8` 为空行（门槛在 `:15`）；759 指针 `repository.js:15` 为 `startComputation` 起始（源序继承在 `:19`） | 下轮修正两处 `文件:行` |
| G2 | `report-b751.md` §2.5 第四点 | 引用「similarity-session.js 沿用既有 @state-holder 登记」不实：代码内无该标记（全仓零命中），登记实际在 M5 计划 `r9-reconstructed.md` §3/模块表；属 675—689 已收束轮交付，非本轮新增 | 统一登记形态：代码内补 `@state-holder` 标记或修正自证表述 |
| G3 | `report-b751.md` §2.4 行 752 | 右键菜单→markDpy 链路的 e2e 旁证（`dpy.spec.js:26`）未按 Q7 点名「过闸未证」 | 补记一条 Q7 说明 |
| G4 | 1068 ①③ | 整轮结束才重排不保位／普通更新保位两句的运行证据仅为 e2e spec 文件（本轮禁跑），报告已如实标「过闸未证」 | 终局勾选第二段前实跑 e2e 收口 |

## §7 结论

12 条 seq 义务段全部有断言承载、实现位置语义相符；四子条在新用例与新消费面上无违例；红态 7/7 变异真实可复现且恢复零漂移；出口自证与实跑一致。阻断数＝0。

B751_FIRST_REVIEW: PASS/0
