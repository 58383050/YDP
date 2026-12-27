# 终局 555 行运行证据复核 r1

**本轮有 109 行待处理。优先修复 R-14 回归，复跑受影响的来源排序与偏好导入用例。** 全量证据运行还发现 4 处越界及一批需要定位到具体断言的引用。109 行按规则 ID 去重，含 106 行证据或权威差异、3 行引用到仍失败的浏览器用例。找到 439 行可关联的运行锚点、1 行专项实机证据、4 行非行为裁决、2 行不适用。运行锚点核对不代替义务段切分和独立终审。

## 候选、行集与产物

- HEAD `7b0c4d4d858271f692ed1614250638d1b18668c6`。矩阵 SHA-256 `E542726B0BADC2CBBB89FA8B639AF2BBD35BD32C7FF2B78C373E1B3F6B1D1105`，S04 独立审核 r2 SHA-256 `B5378A1E4AF1E7364CF02E033167F34563A042960A166DA4056BEF9CD1FF7E7D`。起止两次均核对同一候选的 9 个源码与用例工作树差异，逐文件哈希 9/9 相同。S04 审核时采用早一版矩阵，源码及用例候选一致。见 `matrix-evidence-r1-candidate.log`、`matrix-evidence-r1-candidate-final.log`。
- 首六权威列与原件差异 0。536 G 与 19 后发裁决，规则 ID 无重复。终局矩阵登记 553 已实现、2 不涉及，批次账状态冲突为 0。实现列与批次填账文字不同 359 行，证据列不同 361 行。批次索引、矩阵的精确锚点及补证都保存在 `matrix-evidence-r1-structural.json` 和 `matrix-evidence-r1-linked.json`；文字差异由当前路径与用例承载核实，不直接改判。
- 逐行总表 `matrix-evidence-r1-linked.json` 保留义务、原锚点、用例声明行、名称、状态、执行退出码及原日志定位。待处理逐行清单是 `matrix-evidence-r1-gaps.json`。其中 `replay_inputs` 提供实际引用的 Node 文件与 Playwright 路径/行，`files_only` 保存通过或失败的候选用例。先压缩到相关测试与局部断言，再核对该行的所有义务段。当前有 164 个引用尚未连到局部断言，20 行尚未关联到任何可采信的运行或非行为证据，两数存在交叉。
- 另有 21 行实施位置原写简称或旧行。已按当前符号与真实调用点给出 58 个全路径行段，保留原字符串，见 `matrix-evidence-r1-source-corrections.json`。这些行已有可关联运行锚点，简称与行号修订独立追踪。四处实质越界已计入 109 行。G54 改 `network-health.js:15–40`，G78 改 `names.js:152–168`，G199 改 `exception-notice.js:10–26`。G489 原指前一条限高用例文件的越界行，正确用例 `tests/unit/b03/468-popover-float-up.test.mjs:22` 已补跑，1 通过、退出 0，当前矩阵引用仍待修正。

## 运行结果

| 入口 | 实际输出 | 原始记录 |
| --- | --- | --- |
| Node，按 `commands.json` 的 308 个文件执行一次 `node --test --test-concurrency=1 --test-reporter=<本轮 reporter URI> @files` | 1243 通过、0 失败、0 跳过，退出 0。原始事件均可解析 | `matrix-evidence-r1-node.ndjson`、`matrix-evidence-r1-node-meta.log` |
| Vite 隔离构建 | 775 模块，退出 0 | `matrix-evidence-r1-ui-build.log` |
| Playwright，按 64 个具体 spec 执行 | 365 项，353 通过、12 失败、0 跳过，退出 1 | `matrix-evidence-r1-playwright-run.log`、`matrix-evidence-r1-playwright.json` |
| Playwright，三条滚动用例按仓内默认视口重放 | 3 通过，退出 0。首轮走 1280×900，重放走默认 1280×720 | `matrix-evidence-r1-playwright-replay.log`、`matrix-evidence-r1-playwright-replay.json` |
| 同源码候选 S04 门禁与独立审核 | 全仓串行 3306 项、3305 通过、0 失败、1 跳过；S04 定向 Chromium 32/32。除具名用例外，这些汇总只作门禁 | `s04-history-rem-r2-full.log`、`s04-history-rem-r2-ui.log`、`s04-history-review-r2.md` |

首两次隔离浏览器启动分别遇到就绪探测的守卫拒绝方式与 SSE 上游连接占用。改为异步本地拒绝，并在浏览器下游关闭时释放代理上游。原超时用例 `account-buttons-interaction.spec.js:258` 已独立跑通，完整执行随后结束。三份现场记录为 `matrix-evidence-r1-playwright-first.log`、`matrix-evidence-r1-playwright-proxy-attempt.log`、`matrix-evidence-r1-playwright-sse-check.log`。浏览器、应用和其他夹具在临时目录运行，Node 与浏览器都经本轮自有回环监听守卫，先后串行。批跑副本的启动与参数保存在同前缀的 `playwright-config.mjs`、`run-playwright.mjs`。定向复跑沿用本轮隔离入口，将 `replay_inputs.playwright` 中的 spec 路径带声明行传给 runner。Node 定向用 `node --test --test-concurrency=1 <文件>`，涉及服务的用例沿用同一自有监听守卫。

## 浏览器失败分诊

| 用例重放入口 | 首轮预期与实测 | 本轮判定 |
| --- | --- | --- |
| `artist-panel/row-state.spec.js:100`，断言 :116 | 原断言「该报错暂不可处理」，实际「该报错已更新或暂不可处理」 | G128 原件 :785–786 明许已更新/暂不可处理的安全反馈。现有 `1006-error-button-f13.test.mjs:95` 及真实链 `1006-error-entry-real-chain.test.mjs:181` 通过，核的是失效不误跳及左右同一真实目标。浏览器该次在文字处中止，后续导航断言尚需原例重跑。无据认定产品文案回归 |
| `dashboard/results-artist-groups.spec.js:138`，断言 :157 | 预期返回滚动值 260，收到 175 | SUP-08 原裁决要求跨页返回折叠以及不强制跳顶。默认视口重放整条通过，保留两份结果 |
| `dashboard/results-session.spec.js:73`，断言 :81 | 预期大于 100，收到 88 | G398 原件要求就近有效位置。仓内默认视口完整重放通过 |
| `dashboard/results-source-filter.spec.js:52`，断言 :70 | 预期上滚移除 `sv-hidden`，收到 `rp__toolbar sv-hidden` | G372/383/384/388 的同组精确用例在仓内默认视口完整重放通过 |
| `settings/515-priority-save.spec.js:3`，断言 :42 | 图片期望 `Y,P,X,D,Z`，实际 `P,Y,X,D,Z`。标签期望 `Y,P,X,D,Z`，实际 `Y,D,X,P,Z` | G536 显式提交、回滚和草稿保护仍适用。该用例在 :42 前已核失败回滚、重试成功与请求次数，`515-save-takes-effect.test.mjs:13` 另有真实服务保存/失败原子性取证。R-14 优先级回归阻断完整关联，G555 也引用此例 |
| `settings/516-priority-input.spec.js:3`，断言 :17 | 拖 X 到 Y 时预期首项 X，实测仍 P | 当前 Y 排第二，`movePriority` 按目标下标插入，P 保留在首位。该失败与固定序列回退相符，仍需查明合法拖放与随后键盘断言；真实服务验收加入用例 :45 单独通过，不覆盖拖放 |
| `settings/84-preference-overlap.spec.js:177` 及 `settings/84-preference-refresh.spec.js:75/101/115/215` | 图片草稿、请求载荷或迟到合并结果期望 `Y,P,X,D`，实际 `P,Y,X,D` | G90 的合法导入与冲突不覆盖仍适用。R-14 回退改变了用例前提和显示/写入结果；需在恢复统一顺序后重放五条，独立核导入与保存并发、草稿和迟到读取的义务 |
| `settings/84-preference-refresh.spec.js:26`，断言 :20 | 期望兼容偏好包出现预览，实际预览元素不存在。包传 `Y,X,P,D` | 对照 R-14，此包图片维有合法固定子序列，但候选按另一序列解析。修复后重放，核预览、字段刷新和同文档 UI 状态 |

R-14 用户后发裁决在 `artifacts/B12/rulings.md:311–313`。CLOSING-4 的独立运行已核图片和标签固定子序列 `Y,P,D`、名称 `Y,D,P`（`artifacts/closing-4/ui-align-review.md:42`）。CLOSING-29 考据旧条的施工报告 :93 记录将其改回。本轮执行 `node --input-type=module -e` 导入生产常量，实得 `{"image":["P","Y","D"],"name":["Y","D","P"],"tag":["Y","D","P"]}`（退出 0，`matrix-evidence-r1-r14-probe.log`）。`src/server/db.js:54` 与 `src/server/platform/priority.js:14–29` 都实际消费这份常量。独立列 G82、G535、G536 的权威与行为差异。G90、G537、G555 已在失败命令行统计。根据上述后发裁决，不采用旧序列为准替换测试期望。

## Schedule 九个未勾项

| 规则 | 候选具名结果与指针 |
| --- | --- |
| SUP-01 | `sup-01-deselection-badge.test.mjs:5`、`sup-01-background-completion.test.mjs:9` 通过，分别核即时标记和后台完成后刷新 |
| SUP-02 | `sup-02-reselection-completed.test.mjs:17` 通过，重入保留已完成轮及新 Pixiv 页数未知 |
| SUP-06 | `sup-06-coop-review-unique.test.js:9` 通过，核同一合作作品、同合并待办与账号故障 0 |
| SUP-11 | `sup-11-exception-exit-snapshot.test.js:32`、`exception-filter.spec.js:167` 通过，核归零自动退出前后五类快照不变，以及真实自动退出无抢焦/滚动 |
| SUP-13 | `sup-13-restart-snapshot.test.js:16`、`sup-13-restart-search-empty.spec.js:82` 通过。同库同源重启仍保留五类数据、搜索清空。矩阵浏览器锚点 :77 应修为 :82 |
| REQ-D019-1 | `rotate-download.spec.js:19/47/67/146`、`r13-visual-alignment.spec.js:11`、`preview.spec.js:188`、`738-redownload-tier-angle-rot.test.js:13` 通过，覆盖旋转、图标前景、分卡角度、预览同源、档位入口与原字节落盘。额外文件引用 `1066-static-version-selection.test.js` 四例均过，阈值与尺寸选择建议精确指 :11/:23，实际取件及字节保留使用 :42/:73，按局部义务填锚 |
| REQ-D019-2 | `renamer-subdir.test.js:9` 通过，一层父目录名归属与目录本身不自产记录 |
| REQ-D019-3 | `renamer-subdir.test.js:29/112` 通过，另有 :55 审核同名子目录汇合、保留冲突文件字节，见 Node 原始事件 :452 |
| REQ-D019-4 | `rotate-download.spec.js:19` 与 `738-redownload-tier-angle-rot.test.js:13` 通过，实际即时角度请求落入数字组目录并写角度边车、保留原图字节 |

G269/270/279/280 回到有效裁决、B04 工序登记与 S04 实际执行，作为非行为义务核对。G131/132 的旧 V5 工程范围由有效后发新工程裁决排除。G266 关联同候选的实际 S04 布局和 R-13 实机、正常退出同库重启、独立审核 r2 的具名运行。相应原件和行为记录逐条列在 `matrix-evidence-r1-manual.json`。

## 最高要求 2—5

2. 模块化。本轮未改产品实现。候选 S04 独立审已核观察器、查询、仓储及退出消费者的实际调用方向、职责、状态持有者及新增代码未引入继承。其 1642 文件检查超 20 KB 为 0。全工程模块职责仍由独立终审核定。
3. 权威规则。当前图片/标签排序集中于生产常量和已有解析器。R-14 的有效值应在同一职责点修正，现候选继续沿旧值运行，不能凭取证给这一项判通过。
4. 生产调用面。沿真实调用确认排序常量由初始化和读面消费。四门禁已有同候选原始记录，执行席和独立审核分别核了零读者校验退出 0。汇总不能补产品功能的局部断言。
5. 修改空间。行级证据保留一次运行原始结果与规则索引，多个规则引用同一运行结果，避免反复执行或以复制结果代替定位。候选的排序值已有统一入口，修正后需核同一入口的直接消费方及受影响断言。

本轮交付仅写授权证据目录及隔离运行产物。矩阵、批次账、产品源码和用例未改，未提交或推送。

缺口总数 **109 行**。另有 **21 行**实施位置可按已核实符号修订。

MATRIX_EVIDENCE_R1: GAPS
