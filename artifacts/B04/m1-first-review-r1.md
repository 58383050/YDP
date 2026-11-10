# 一审 r1 · B04 M1 施工（引擎与队列，30 条 seq）

> 审核对象：`artifacts/B04/construction-plan.md`（91527 B / `d336f6ae…c4431b` / 822 行，两审 PASS，本批唯一施工依据）、22 件 `src/`+`tests/` 产物、`artifacts/B04/m1-report.md`（14033 B / `D8BEC4FD…8A5F0B`）、`artifacts/B04/evidence/m1-node.txt`（87506 B / `4C464014…5D3C4`）。
> 本轮范围 seq 614—639、1032、1033、1038、1067（30 条）。
> 判据 = 项目最高要求五项：①功能完整（每条规则落地且有可运行证据，不丢 seq 覆盖；勾选表终态只在 B00—B12 全部施工后一次性判，不作单批收口条件）；②模块化（依赖单向、职责分层、领域可脱离 UI 测试，单文件 ≤20 KB，超限按功能边界拆分）；③禁止补丁套补丁（同一业务规则一个权威实现，不覆写/旁路/兼容层/后置修缮）；④禁止给不存在的东西加判定、校验（不放无调用方的公开面、不对上层已保证的不变量重复校验、不写不可达分支、不为「以后可能」写回退）；⑤必须留下良好的修改空间（一个小改动不牵涉太多，同一事实不在多处重复表示）。
> 执行方式：只读审核，除本报告外未改任何文件；未读 `HANDOFF.md` / `PLAYBOOK.md`；未进 plan mode / ExitPlanMode；未 `git add/commit/checkout`；未跑写盘命令（`node --test`、`verify-*.mjs`、`git status/diff`、静态 grep 均为只读）。被拒命令如实标注「未执行」。原件取自 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`（`GM_F04.json`、`GENERAL_LOCKED.json`、`DOMAIN_LOCKED.json`）与 `ledger/DECISION_LEDGER.md` §2 SUP-05。

## 结论

**FAIL / 3 阻断。**

门槛全绿、结构纪律大体成立：单文件体积 count=0、裸 `node --test` 0 fail、四校验器末行 PASS、010 五表唯一写者、三档唯一实现、engine 零直接网络原语、越界文件零改动，均复算属实（见「判据门槛复算」）。但本 M 的核心产物「引擎」在生产面**没有任何调用方**：`createEngine`（`engine.js:8`）与 `createGates`（`gates.js:9`）全 `src/` 只有定义、无调用；`runTasks`（`engine.js:113`）/`enqueueRescan`（`engine.js:128`）无生产触发源。报告 §5-1 自认此缺口，却以第 4 项「不为缺席造 stub」为之辩护、并在 §2/§4 把 30/30 记成「逐条有落点与用例」，与方案 §10.4 L707「不得因编排落地改判／方案阶段记账保持未实现（不预支）」及最高要求 1 第一段③「未交付项逐条有归属」冲突；方案 §3.3 L127/L131 两个 M1 调用点亦未落地且未逐条登记。故判 FAIL，阻断 3 条：B1 功能完整/记账、B2 §5-1 的第 4 项辩护、B3 §3.3 调用点缺位与注释散文填充。

## 30 条 seq 逐条判定

原件结论一列逐字回 `GM_F04.json` / `GENERAL_LOCKED.json` / `DOMAIN_LOCKED.json` / `DECISION_LEDGER.md`；用例是否实存一列核 `m1-node.txt` 的 `✔` 行与末行汇总。

| seq | 原件结论 | 实现落点 | 用例是否实存 | 判定 |
|---:|---|---|---|---|
| 614 | GM-048「已收录画师的新作品自动检查仅在应用启动时按既有调度触发；用户刷新瀑布流只刷新已有数据，不触发新一轮增量查新」 | `rounds.js:15 ensureStartupRound` + `main.js:268—269` 启动链；crawl 域无定时器（grep 0 命中） | ✔ L113 | 成立（触发时机与「不另开轮」成立）。注：启动链只登记轮次/任务、不执行；「自动检查」执行链随 B1 待接线 |
| 615 | GM-050「批量抓取多位画师时某一画师失败不能卡住其余画师的后续处理；失败任务之后再重试」 | `engine.js:84—87` 失败隔离、`engine.js:113—124 runTasks` 重试、`scheduler.js:76` | ✔ L99 | 成立（测试级，调用方＝测试 `engine.runTasks()`；生产 drain 缺位见 B1） |
| 616 | GM-058「后台重启后恢复并持续处理未完成的画师抓取管理状态和任务」 | `scheduler.js:83 recover` + `queue.js:17` + `main.js:211—228` | ✔ L115 | 成立（恢复与进度保留）；「持续处理」的执行链随 B1 |
| 617 | GM-059「日常抓取已有画师优先增量；新增画师首次全量获取历史」 | `scope.js:7 decideFetchMode`（依据 `account.first_full_done`） | ✔ L117、L474—476 | 成立 |
| 618 | GM-091「任务完成不额外弹出阻塞通知；保留现有页面状态与日志」 | 本 M 无代码，主落点 TP UI 负向归 M4；侧证 `627` 路由枚举 0 命中 | 归属项 | **归属合理**（按派单只核归属，不要求本 M 实现） |
| 619 | GM-126「抓取任务正在进行时连续点击刷新不会重复创建相同抓取任务」 | `scheduler.js:26—37 ensureTask`（`findActiveTaskByArtist`） | ✔ L117、L472 | 成立 |
| 620 | GM-138「同画师作品入流须通过 GM-324 必要相似度门控」 | `gates.js:29—48 applySimilarity`（未过 `similarityOk` 不入流） | ✔ L450、L455 | 成立（判定本体单一权威）；「入流」瀑布流呈现待依赖 @B05，gates 无生产调用方见 B1 |
| 621 | GM-144「异常中断的图片处理批次从合法、已持久化进度恢复；可发布部分须满足 GM-324/325 实际门槛」 | `engine.js:92/95` 进度先持久化再步进 + `010_crawl.sql:crawl_task.progress_json` + `scheduler.js:83` | ✔ L451、L115 | 成立（测试级） |
| 622 | GM-145「封面处理阻塞当前批次时展示适度失败状态，不制造阻塞式弹窗」 | 本 M 无 UI，主落点 TSP 归 M4；引擎半区＝615 失败不阻塞 | 归属项 | **归属合理** |
| 623 | GM-146「同画师一轮正在处理时发现的同期新图并入该轮候选」 | `gates.js:62—66 routeDiscovery → merge_current` | ✔ L103、L458 | 成立（分派判定唯一实现） |
| 624 | GM-218「允许人工对已管理的某一画师执行平台账号覆盖范围内的历史作品全量重扫，只补缺漏」 | `scope.js:13 isManaged` + `routes.js:15—27` 拒绝未管理 + `engine.js:36 revisited` 不重投 | ✔ L477、L107 | 成立（服务侧） |
| 625 | GM-219「画师列表右键菜单提供全量重扫入口，执行前确认」 | `routes.js:10 POST /api/crawl/rescan` + `main.js:239`；右键/确认 UI 半区归 M4 | ✔ L107 | 服务侧成立；UI 半区 **归属合理**（M4） |
| 626 | GM-220「**已启动的常规增量抓取完成后，排队的画师历史全量重扫按队列执行**；同画师重复提交请求合并」 | `engine.js:130 countActiveIncrementalTasks()>0` 只实现「增量进行中不启动」；`repository.js:172` 合并 | ✔ L109、L462 | **不成立**：缺「增量完成后自动 kick 触发队列执行」。测试（`rescan-queue.test.js:96—118`）手工 `scheduler.complete`＋`rounds.closeIfIdle` 再**手工第二次** `engine.enqueueRescan()`；生产无任何代码在完成时触发。报告 §5-1 自认「626 完成后自动 kick…随被调方落地里程碑补」 |
| 627 | GM-221「已确认排队的全量重扫不增加取消排队入口；与旧任务归并、防重复执行」 | `queue.js` 无取消导出、`routes.js` 仅 1 端点、`repository.js:187 claimNextRescan` | ✔ L108、L465 | 成立（负向枚举 0 命中） |
| 628 | GM-222「等待中的画师全量重扫在后端重启后自动恢复排队执行，并保持队列顺序」 | `queue.js:17 recover` + `010_crawl.sql rescan_queue` 持久 | ✔ L116、L466 | 成立（恢复排队与顺序）；「执行」同 B1 共享缺口 |
| 629 | GM-223「在画师列表里直接显示该画师全量重扫的排队、扫描及失败重试等状态」 | 本 M 无代码，主落点 ROWST 归 M4 | 归属项 | **归属合理** |
| 630 | GM-232「全量重扫完成不额外发弹窗、提示或统计页；结果记录在软件已有日志，画师任务状态正常结束」 | `engine.js:143—152 done` 结算（队列半区）；LJ 半区归 M2 | ✔ L467 | 队列半区成立；日志半区 **归属合理**（M2） |
| 631 | GM-233「多个画师历史全量重扫按用户确认提交先后 FIFO 执行，重启继续保留队列顺序」 | `repository.js:187 claimNextRescan`（id 序＝确认先后） | ✔ L110、L463 | 成立（FIFO 判定） |
| 632 | GM-234「某画师全量重扫**持续失败时独立自动重试**，不阻塞其他画师已排队的全量重扫」 | `engine.js:135—136 promoteFailedRescan` + 一次重试 pass | ✔ L111 | **不成立**：缺「持续重试触发源」。测试（`rescan-queue.test.js:139—160`）在失败后**手工再调** `engine.enqueueRescan()` 才完成「后续触发继续独立重试」；生产无触发源。报告 §5-1 自认「632 持续重试触发源…随被调方落地里程碑补」 |
| 633 | GM-241「自动恢复账号补扫与用户手动全量重扫共用 FIFO 队列，按进入顺序执行」 | `queue.js:11` 单一提交口 + `rescan_queue` 唯一表（结构核） | ✔ L112、L468 | 成立 |
| 634 | GM-242「同画师的自动历史补扫与人工全量重扫扫描范围有交集时自动合并、保留最早排队位置、不漏处理任务范围」 | `repository.js:172—186 enqueueRescan` 合并保留最早位 | ✔ L112、L462 | 成立 |
| 635 | GM-315「不设置为解除批次阻塞而人工排除、跳过相似度失败作品的按钮或流程；…实际入流时机必须遵守 GM-324/325」 | `gates.js:29` 失败不入流 + 无排除/跳过写路径（枚举 0） | ✔ L104 | 服务侧成立；「封面包位后台自动重试、成功后原位补齐」执行本体（747—749）**归属合理**（B06，方案 §10.4 L705） |
| 636 | GM-324「统一进入待发布集合；…扫描完毕且满足必要相似度检索要求后于同一发布时点一起进入瀑布流；扫描/检索期间仅保存候选」 | `gates.js:18—48`（`candidate→gate_pending→released/partial_released` 唯一权威） + `010_crawl.sql crawl_work` | ✔ L101、L453—454 | 门槛判定＋集合状态翻转成立（测试级）；「一起进入瀑布流」待依赖 @B05（方案 §10.4 L703）；生产调用链缺位见 B1 |
| 637 | GM-325「本轮历史重扫已完成前提下，成功完成必要相似度的合格作品先行发布；未成功项继续自动重试；禁止人工强行排除或跳过」 | `gates.js:29—48 partial_released` + `settling` 前置 | ✔ L456—457 | 成立（测试级）；终态随 636 同判 |
| 638 | GM-326「同画师旧轮存在失败残留时，后来确实划分为新一轮的作品可以独立开展…不等待旧轮恢复」 | `gates.js:62—66 independent_new_round` + `rounds.js:28 closeIfIdle`（残留不关闭） | ✔ L105、L460 | 分派判定成立；「确实划分新一轮」的开轮动作由调用方执行（§5-5 声明 M3 组合根接缝）**归属合理** |
| 639 | GM-327「同画师手动历史重扫正在运行时，同期增量发现的新作品必须并入该重扫轮次…不得误用 GM-326 拆开本轮」 | `gates.js:62—64 merge_into_rescan` + `engine.js` 并入执行 | ✔ L102、L459 | 成立 |
| 1032 | G04「所有前台加载、下载、排列、检索最高优先；抓取资料后封面缓存与相似检索后台持续进行」 | 复用既有 `platform/works/backfill.js:65/83` 的 `tier:'background'` 取数链（不建第二套），经 `engine.js:21—28` 注入 `fetchRecords` | ✔ L98（真 `createRecordFetcher`＋`stubPool`＋`fakePixiv` 真 socket，断言 `call.tier==='background'`） | 成立（复用 B02 既有权威，符合第 3 项）；但 `engine.js` 本身零 `http-get` import、生产侧无 `fetchRecords` 接线，见 B1/B3 |
| 1033 | G05「按旧项目准入机制获取画师作品资料，封面缓存与相似度匹配逐对进行；旧作品已完成配对可复用」 | `engine.js:34—70`（准入→候选→尺寸→`pairs.findRecord` 复用→`pairs.cover/similarity` 逐对串行→`kind:'pair'` 回执落账） | ✔ L447、L66—88 integration L66—88 | **不成立（记账层）**：方案 §10.4 L707 明令「若 B05 相似检索／B06 封面缓存本体未交付，则 (b)『可运行交付与生产调用链』不成立，相关段只能判『未实现』，**不得因编排落地改判**；方案阶段记账保持『未实现』（不预支）」。报告 §5-2 虽提该段，§2 仍列 1033 为 30/30 落点、§4-1 仍称「30/30 逐条有落点与用例」→ 归 B1 |
| 1038 | G11「在确认作品真实尺寸并通过统一准入后才处理其封面候选及封面缓存，不为封面重复维护不同阈值」 | `engine.js:43—46`（`record.resolution ?? pages[].resolution` 事实存在才进配对） | ✔ L449 | 成立（阈值单一＝统一准入） |
| 1067 | RUN-01「同轮合格新图与历史重扫补录须满足扫描完成和必要相似度完成后同批入流；少数失败项允许成功部分先发，失败持续重试；后续新轮独立；重扫进行中同期新作并入当前重扫轮」 | 跟随 636—639（gates 全体），不另建第二套判定（方案 §7 L551、§10.4 L704） | ✔ L106、L461 | 成立（汇总行跟随，单一实现）；终态随 636—639 同判 |

30 行中：成立 21（其中若干带「生产调用链待接线」注记）、归属合理 6（618/622/629/630/635/625 UI 半区）、**不成立 3（626/632/1033）**。三条不成立均落在 B1。

## 其余判定项

| 判定项 | 结论 | 依据（file:line / 命令＋实际输出） |
|---|---|---|
| 判定项 2 · 五表单一写者、门槛单一入口、三档单一实现、不复制 B02 判定 | **PASS** | `grep -rnE "(INSERT INTO\|UPDATE\|DELETE FROM) (crawl_round\|crawl_task\|crawl_task_event\|crawl_work\|rescan_queue)" src tests --include=*.js \| grep -v crawl/repository.js` → 无命中；写库全在 `repository.js`。`tierFor` 仅 `scheduler.js:9`（内部不导出，`verify-readers` → `PASS ZERO-READER keys=634`）。`gates.js` 零 import，620/1067 只引用不另建门槛。队列唯一 `rescan_queue`（`queue.js:2—3` 结构核）。`admission.admitSourceRecord` 仅 `engine.js:35` 注入调用，未改 `admission.js`（`git diff` 空）。 |
| 判定项 3 · 依赖方向 `routes→crawl/*→repository→db`、gates 只调 admission 导出、engine 零直接网络原语 | **PASS** | `grep -rnE "from ['\"].*(admission\|http-get\|identity\|port-pool)" src/server/crawl/` → (none)。`engine.js` 无 `fetch/undici/socket`；静态守卫 `tests/unit/crawl/engine.test.js:134—140`（`BANNED` 正则）→ ✔ L452。出网只经注入 `fetchRecords`→既有 `backfill.js:65/83`（`tier:'background'`）→适配器→`http-get.js`。`http-get` 实测 importers 8 个文件，**不含 `crawl/engine.js`**。crawl 域无 `setInterval/setTimeout/cron`（grep 0）。`routes.js` 仅 1 端点；cancel/pause/skip/exclude 仅出现在注释（第 4 项负向面成立）。 |
| 判定项 4 · §5-1「不为缺席造 stub」是否第 4 项正确使用 / 还是「功能没接上」 | **FAIL（见 B2）** | **结论：两者都不成立。实质是「功能没接上」——生产调用链缺失（§5-1 自认），而用第 4 项做的辩护不成立。** 第 4 项禁的是「不放无调用方的公开面」；`createEngine`(`engine.js:8`)/`createGates`(`gates.js:9`) 恰恰是落在 `src/` 的无生产调用方公开面（全 `src` grep 仅定义、`main.js:198—199` 明写「本 M 不构造 engine」）。造 stub 确属第 4 项「为以后可能写回退」，但**不能反过来为一个整体无调用方的编排层辩护**；缺口的正当依据只能是最高要求 1 第一段③（未交付项有归属）与 `ledger/BATCH_PLAN.md` §6.1「待依赖」，且须写明依赖批次与依赖点。 |
| 判定项 4 · §5-7「EGRESS_WHITELIST 登记 engine 但 engine 无直接 import」是否死登记 | **成立（非死登记），但引出 B3** | `EGRESS_WHITELIST` 是 allow-list：守卫 `egress-whitelist.test.js:52—59` 只判 `importers ⊆ whitelist`（扫描非空＋逐个 `has`），**不判** `whitelist ⊆ importers`。同表已有先例 `identity/identify.js:16`（「M5 首个消费者，尚未落盘」）、`:26—27` refresh/backfill/metadata 的「每批登记」；方案 §2.4 L96、§8.6 L602 明令 +1。故 `+1`（`:28`）本身合规、非第 4 项「给不存在的东西加判定」。但「登记」与「事实」分离：engine.js 实测非 importer，方案 §3.3 L127 的调用点未落地 → 归 B3，不单独算 §5-7 死登记。 |
| 判定项 4 · §5-6「SUP-05 降档立即性」对照原文 | **成立** | SUP-05 D019-1 原文（`DECISION_LEDGER.md:71`）「取消勾选后其未完成任务降为第二优先，不取消、不改任务内容、不影响已得成果与历史」**不含「立即」**；原文唯一「立即」在 D019-3（`:73`）「高优先级任务结束后**立即接续**被暂停的任务」，对象是接续而非降档。`:76` 验收断言只要求「降入第二档继续排队（不消失、不取消）」；`:77` 约束 PF-048/G03「不新增任何用户可操作的暂停、取消或插队入口，暂停只发生在调度层」。若新增「勾选变更事件面」即时重算，反而是无 seq 支撑的新事件面（第 4 项）。`scheduler.js:15—19 reTier` 在 `claimNext`(41)/`atBoundary`(54) 重算并只改 `tier`（D019-2），✔ L469—471 三档/次序/插队用例全 pass。 |
| 判定项 5 · 体积 count、裸 `node --test`、四校验器末行 | **PASS** | 复算实际输出见下方「判据门槛复算」：`>20000 B` count=**0**；裸 `node --test` → `tests 693 / pass 692 / fail 0 / cancelled 0 / skipped 1 / duration_ms 10314.7782`；四校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`、`PASS ZERO-READER keys=634`。与主控实测（9675 ms）仅时序差异，计数一致。 |
| 判定项 6 · §2 每行用例名实存且 pass（抽查 ≥10，含 614/620/636/1032/1067） | **PASS（有 B3 例外）** | 抽查 24 条 `✔` 行实存：`614` L113、`615` L99、`616/621` L115、`617` L117/L474—476、`619` L117/L472、`620` L450/L455、`621` L451、`623` L103/L458、`624` L477、`625` L107、`626` L109/L462、`627` L108/L465、`628` L116/L466、`630` L467、`631` L110/L463、`632` L111、`633/634` L112/L468、`635` L104、`636` L101/L453—454、`637` L456—457、`638` L105/L460、`639` L102/L459、`1032` L98、`1033` L447、`1038` L449、`1067` L106/L461、SUP-05 L469—471。evidence 末行 `ℹ tests 602 / ℹ pass 601 / ℹ fail 0 / ℹ skipped 1 / ℹ duration_ms 8970.7345`，601 条 `✔`、无 `not ok`。**非阻断观察**：报告 §3 把 `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"`（602 例）标为「全量」，比裸 `node --test`（693）少 91 例既有用例，措辞不准（两者 fail=0）。**B3 例外**：`queue.js:5` 头注声称「队列投递到执行编排的方向＝本文件持久面 → engine（方案 §3.3）」但无代码承载，属散文填充；`626`(L109)/`632`(L111) 用例名声称「完成后…按队列执行」「持续失败…独立自动重试」，实测为测试手工二次调 `engine.enqueueRescan()` 驱动，用例名超过实产。 |
| 判定项 7 · 五项逐条 | **1 FAIL / 2 PASS（B3 注记）/ 3 PASS / 4 FAIL / 5 PASS** | ①功能完整：FAIL（B1：30/30 过声明、未交付项归属不精确、§10.4 L707 不预支被违反）。②模块化：PASS（按功能边界拆 8 个 crawl 模块，最大 `repository.js` 9606 B，count=0；依赖单向；领域 51 例脱离 UI 可测）——但 §3.3 L127/L131 两个调用点缺位，见 B3。③禁止补丁套补丁：PASS（010 五表唯一写者、门槛/三档/队列各单一权威、准入复用不改文件、迁移只追加不改 001—009）。④禁止给不存在的东西加判定：FAIL（B2）。⑤良好修改空间：PASS（tier/release_state/queue status/进度游标各一处；010 头注逐列标 seq；既有文件仅 3 处最小改动 `48 insertions(+), 2 deletions(-)`；方案 §2.4 grep 锚唯一命中）。 |
| 判定项 8 · 越界（fill.json / rule-table.md / acceptance CSV / ledger / port-pool / 001—009） | **PASS** | `git status --porcelain -- ledger/fill.json ledger/rule-table.md ledger/ artifacts/acceptance/ src/server/platform/port-pool.js src/server/platform/works/admission.js src/server/db/migrations/00[1-9]_*` → 空。`git status --porcelain -uall -- src/ tests/` → 22 行（19 新增＋3 改动 `main.js`/`db.test.js`/`egress-whitelist.test.js`），与报告 §1 清单一致。`git diff --stat` 三处既有改动 `3 files changed, 48 insertions(+), 2 deletions(-)`。 |
| 报告 §5 九条逐条 | 1 FAIL / 2 部分 / 3—6、8—9 成立 / 7 部分 | ①**FAIL**（B1+B2：engine 生产装配缺位是「功能没接上」且辩护/记账均错）。②1033(b) 按 §10.4 判「未实现、不自行改判」的方向正确，但 §2/§4 未据此改判 → 并入 B1。③635 封面补齐本体归 B06（747—749）、M1 交付门槛＋无排除/跳过＋失败待发布 → 归属合理，成立。④618/622/629→M4、630 LJ→M2、625 AR→M4 → 归属合理，成立。⑤638 开轮位由调用方执行（M3 组合根接缝），`routeDiscovery` 分派已交付 → 归属合理，成立。⑥成立（见上 §5-6）。⑦白名单 +1 非死登记（成立），但 §3.3 L127 调用点未落地 → B3。⑧前置残留 `HANDOFF.md`/`test-results/` 未触碰；本任务未 add/commit/tag、未改越界文件 → 成立（已复算）。⑨1 skipped 为既有用例 → 成立。 |

### 判据门槛复算（本轮实际输出，非报告自述）

```
$ find src tests -type f -size +20000c | wc -l
0

$ node --test                      # 裸命令，全量
ℹ tests 693
ℹ pass 692
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ duration_ms 10314.7782

$ node tools/verify-batch-plan.mjs        → PASS V1–V7
$ node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
$ node tools/verify-batch-table.mjs B04   → PASS BATCH-TABLE B04
$ node tools/verify-readers.mjs           → PASS ZERO-READER keys=634

$ git status --porcelain -uall -- src/ tests/   → 22 行（19 ?? + 3 M）
$ git status --porcelain -- ledger/ artifacts/acceptance/ src/server/platform/port-pool.js
  → （空）

$ grep -rlE "from ['\"][^'\"]*http-get\.js|import ['\"][^'\"]*http-get\.js" src --include=*.js
src/server/account-health/probe-runner.js
src/server/identity/identify.js
src/server/platform/accounts/login.js
src/server/platform/adapters/danbooru.js
src/server/platform/adapters/pixiv.js
src/server/platform/adapters/registry.js
src/server/platform/adapters/yandere.js
src/server/platform/network-health.js
（不含 src/server/crawl/engine.js）

$ grep -rnE "createEngine\(|createGates\(" src/   → 仅 engine.js:8 / gates.js:9 两处定义，无调用点
```

被拒命令：从 Bash 直接调 `powershell.exe` 打印原件被安全策略拦下一次，改用 PowerShell 工具重跑成功，无「未执行」残留项。

## 阻断明细

**B1 · 功能完整／记账：30/30 过声明，生产调用链缺口未按「未实现／待依赖」精确归属（违反第 1 项 ＋ 最高要求 1 第一段③ ＋ 方案 §10.4 L707）**

- `artifacts/B04/m1-report.md:88`（§4-1）「上表 **30/30 逐条有落点与用例**，不丢 seq…本 M 未交付项（618/622/629 UI 半区、630 LJ 半区、635 UI 半区与 747—749）逐条有归属」；`:41—76`（§2）30 行落点表把 626/632/1032/1033/1038/620/636—639/1067 全列为已落点。
- `artifacts/B04/m1-report.md:96`（§5-1）自认「`runTasks/enqueueRescan` 的生产触发接线（含 **626 完成后自动 kick、632 持续重试触发源**）随被调方落地里程碑补」；`:102`（§5-7）自认「engine.js 本身暂无直接 import」。
- 方案 `construction-plan.md:707`（§10.4）原文：「**若 B05 相似检索 / B06 封面缓存本体未交付，则 (b)『可运行交付与生产调用链』不成立，相关段只能判『未实现』，不得因编排落地改判**；方案阶段记账保持『未实现』（不预支）」；`:703` 对 636—639 要求「有生产调用链」、回填 `depends=["B05"]`；`:705` 对 635 `depends=["B06"]`。
- `AGENTS.md` 收口判据第一段③「本批未交付的 seq 逐条有归属（`depends` 指向 `@Bxx`，或列入本批欠账清单并写去向）」；`ledger/BATCH_PLAN.md` §6.1「待依赖…须写明**依赖批次与依赖点**」。
- 实产佐证：`main.js:198—199`「本 M 不构造 engine」；`main.js:211—221 crawlStartup.register()` 只登记轮次/任务/恢复，**无执行 drain**；`engine.js:113/128` 无生产调用（全 `src/` grep 仅定义）；`routes.js:10` 提交后 `queue.js:12 → repository.enqueueRescan` 只写库、无认领执行者。`rescan-queue.test.js:96—118`（626）、`:139—160`（632）均由测试手工二次调 `engine.enqueueRescan()` 驱动，用例名超过实产。
- **怎么改**：①把 626/632/1032/1033/1038/620/636—639/1067 中「(b) 可运行交付与生产调用链不成立」的义务段从 §2 的「已落点/30-30」降为「**未实现**」或「**待依赖**」，逐条写明依赖批次（`@B05`／`@B06`）与依赖点（具体 seq：674、683/686、747—749 等）及接缝里程碑；§2 表增「状态」列区分 已实现／待依赖／未实现。②§4-1 的「未交付项」清单补入 §5-1/§5-7 全部缺口（engine 生产装配、`runTasks`/`enqueueRescan` 触发、626 kick、632 触发源、engine→http-get 直接 import），并删去「30/30 逐条有落点」的过声明，改写为「30/30 有落点或归属，其中 N 条为待依赖/未实现」。③§5-1 把「随被调方落地里程碑补」写成明确的 `@B05`/`@B06` ＋ 接缝 M 号 ＋「内容层，届时回一审」。④635/636—639/1067 按方案 §10.4 L703—705 写 `depends`（当前 §5 未给 `depends` 指针）。此改法只动交付登记，不动产品代码，不违反第 2—5 项。

**B2 · §5-1 以第 4 项为「不构造 engine」辩护，属判据倒置（违反第 4 项）**

- `artifacts/B04/m1-report.md:96`（§5-1）「构造 engine 必须注入 pairs；**不为缺席被调方造 stub/开关（最高要求 4）**」；`:91`（§4-4）「新增导出各有调用方（…**engine/repository/gates 全部被测试与互相调用**）」；`main.js:198—199` 同口径「不为被调方预置空壳（最高要求 4）」。
- 第 4 项原文（AGENTS.md 最高要求 4）「**不放无调用方的公开面**…不为『以后可能』写回退」。`src/server/crawl/engine.js:8 createEngine`、`gates.js:9 createGates`、`engine.js:154 { executeTask, runTasks, enqueueRescan }`、`gates.js:9—68` 全部方法：全 `src/` grep 无生产调用点，唯一调用方是 `tests/` 与 engine↔gates 内部互调；这正是「无调用方的公开面」。把「测试调用方」当作第 4 项意义上的「调用方」（§4-4）与判据冲突。
- **结论**：造 stub 确属第 4 项所禁，但**不能用来反证「整体无调用方的编排层」合规**；该缺口的合法依据是第一段③＋§6.1 待依赖（即 B1 的记账修正），不是第 4 项。§5-1 判「第 4 项的正确使用」不成立，判「功能没接上」成立。
- **怎么改**：删去 §5-1／§4-4／`main.js:198—199` 中「最高要求 4」的辩护措辞，改为「按最高要求 1 第一段③／`BATCH_PLAN.md` §6.1 登记为待依赖 @B05/@B06（依赖点＝pairs 计算/存储本体）」；§4-4 如实区分「生产调用方」（repository/rounds/scheduler/queue/scope/routes 已接线）与「测试调用方」（engine/gates），或明确二者为跨批待接线编排层并在 §5 登记接缝。此改法只动报告与注释措辞，不动产品代码，不违反第 2—5 项。

**B3 · 方案 §3.3 两个 M1 调用点未落地且未逐条登记；注释声称不存在的调用方向（违反第 2 项 ＋ 判定项 6 ＋ 第 5 项）**

- 方案 `construction-plan.md:127`（§3.3）「| `crawl/engine.js` | `platform/http-get.js` | **抓取出网唯一通道（白名单 +1）** |」；`:131`「| `crawl/queue.js` | `crawl/engine.js#enqueueRescan` | **队列投递到执行编排** |」；`:649`（M1 产物行）「出网白名单 +1」。
- 实产：`src/server/crawl/queue.js:12` 是 `return repository.enqueueRescan({ artistId, now: clock() });`（写库），**不是** `engine#enqueueRescan`；`engine.js` 零 `http-get` import（实测 8 个 importers 不含它）；`tests/unit/platform/egress-whitelist.test.js:28` 已 +1 登记 engine 为调用方，与事实分离（§5-7 自认）。
- `src/server/crawl/queue.js:5—7` 头注：「队列投递到执行编排的方向＝本文件持久面 → engine（方案 §3.3：crawl/queue.js → engine）：认领/失败回队的写路径在 repository…**执行循环在 engine**」——注释声明了一个**没有代码**的调用方向，属判定项 6「散文填充」，且把同一事实（队列→执行的方向）在注释与代码两处作了互相矛盾表示（第 5 项）。
- **怎么改**：①或在 M1 用现存依赖补上 §3.3 L131 的 `queue → engine#enqueueRescan` 链路与 L127 的 engine 出网点（若确需，须同时给出真实 `pairs`/`fetchRecords` 注入且不造 stub，见 B2）；若确属跨批延迟，则把这两个调用点**逐条**列入 §5 欠账清单，写明接缝里程碑与 `@Bxx`，不得只由 `queue.js:5` 注释代劳。②删除/改写 `queue.js:5—7` 那条无代码支撑的方向声明，改为如实写「本文件只承载提交与重启恢复；执行循环接缝登记见 §5 第 N 条」。③`EGRESS_WHITELIST` 的 +1（`:28`）若保留，须与「engine 为 `http-get` 调用方」的事实同时成立；否则按第 4 项撤去该登记并重跑 `egress-whitelist.test.js`。此改法按既有职责边界修，不新建层、不压缩、不为拆而拆，不违反第 2—5 项。

---

整改后候选字节变化属**内容层**（`m1-report.md`、`main.js`、`queue.js` 任一字节变化均须回一审 r2，同一审核会话 `--resume`；一审 PASS 且候选一致才可二审）。本轮一审仅判本候选，不构成 B04 收口、不构成功能已实现。

FINAL: FAIL/3
