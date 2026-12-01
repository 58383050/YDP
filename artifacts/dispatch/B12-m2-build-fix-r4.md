判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。
# 任务：B12 M2 整改 r4（终局二审 5 条阻断 + 相邻路径）

BATCH=B12
SEQ=832,833,884,907,945
MUTATE=src/server/http/routes.js,src/server/library/renamer.js,src/server/library/scanner.js,src/server/attribution/confirm.js,src/server/attribution/review.js,src/server/attribution/undo.js,src/server/cover/generator.js,src/server/image/format.js,src/server/download/redownload.js,src/server/download/service.js,src/server/download/deferred-request.js,src/server/account-health/probe-runner.js,src/web/waterfall/download-actions.js,src/web/waterfall/WaterfallPage.vue,src/web/waterfall/PreviewDialog.vue,src/web/shell/SourceManagerModal.vue,tests/**,artifacts/B12/m2-build-fix-r4.md

允许写：上述清单内文件；其余目录只读；不提交。账目由主控回填。若发现必须动清单外文件：报告里写「需扩范围：文件:行 + 为什么清单内文件无法承载」然后停下。

## 1. 判据来源（必读原文）

`artifacts/B12/review/b12-closeout-second.md`：`B12_CLOSEOUT_SECOND: FAIL`，M2 五条全部阻断（M2-01…M2-05）。下面每条的「阻断证据」是该报告实测输出，逐条读原文核对，不要只看本摘要。

**共同要求**：不许只让自己写的用例转绿。每条必须覆盖报告给的反例路径（多画师、无关证据类型、像素级损坏、延迟排队、真实 UI 入口），并把该反例写成用例。

## 2. 五条阻断

### 832 · 多画师同批改名：磁盘已搬、库回滚

- 实测：两画师同批改名，第二个撞已占用目标 → `error=target_folder_exists`，`files=[occupied-target, other-old, 新标准名]`，`stored=旧名`，库指向的目录已不存在。
- 路径：`settings/routes.js:15 → platform/priority.js:116-120 → http/routes.js:108-114 → library/renamer.js:81-96`。
- 要求：一批改名要么全部生效（库与磁盘一致），要么全部不发生（磁盘也不动）；不允许「库回滚、盘已搬」。冲突目标须在动手前被识别，或按同一事务语义补偿。
- 用例：`tests/unit/b12/832-*` 增一条两画师、第二个目标被占用的用例，断言失败后 `artist_folder.rel_path` 与磁盘目录、图片字节三者一致。

### 833 · 证据谓词接受无关证据；D 标签撤销回绑不完整

- 实测 1：事项 evidence 只有 `{type:"participant_update", marker:"audit metadata only"}`（与身份无关）→ `http=200 status=resolved bindings=1 applied=1`，应为 `400 correction_evidence_required` 且 open、无绑定、无 applied。
- 实测 2：`833-d-undo.test.mjs` → `http=200 restored=true before=1 after=1 expected=2 item=open`——D 标签撤销只把事项回写 open，没有把绑定恢复到撤销前的数量（`undo.js:25-47,55-67` 只对 `account_ownership` 回绑）。
- 要求：证据判定只认**能证明该次身份修正的事实**（类型与来源都要对得上），无关类型的 evidence 一律不算；D 标签撤销要把绑定恢复到与 `account_ownership` 同等的完整性。
- 用例：两条反例各写一条（无关证据被拒；D 标签撤销后绑定计数回到撤销前）。

### 884 · 只探测文件头/元数据，像素解码失败仍返回坏图

- 实测：损坏 PNG 的 IDAT 字节、metadata 仍可解析 → `http=200 fullyDecodes=false sourceFetches=1 stillCorrupt=true`。
- 路径：`cover/routes.js:33-43 → generator.js:188-198 → image/format.js:349-371`。
- 要求：缓存可用性判定必须能识别「容器/元数据正常但像素不可解码」；损坏则按既有单次生成链重建，健康命中不重复抓取。
- 用例：`884-*` 增一条「IDAT 损坏、元数据可解析」的用例，断言重建后 `fullyDecodes=true` 且只抓取一次。
- 附带：该实测同时反证 972「普通封面自动替换」——若 972 的义务确由本链承担，在报告里说明修复后 972 如何被满足；不要求本轮改 972 的账。

### 907 · 延迟排队丢失 force；前端无重下入口

- 实测 1：首次 429 后恢复，`deferred=true waiting=false tasks=1`（应 2）——排队记录没带 `force`，`deferred-request.js:16-25 → service.js:179-182`。
- 实测 2：桌面卡片与详情页下载经 `WaterfallPage.vue:379-380`、`PreviewDialog.vue:160`、`download-actions.js:13` 走普通请求，**生产前端没有人工重下入口**。
- 要求：① 延迟队列把人工 `force` 意图带到恢复后；② 前端提供人工重下入口（已拥有作品显式重下），走同一 `/api/library/redownload` 语义，不新增第二套开关。
- 用例：延迟路径用例（429→恢复→任务 2、原图不变）；前端入口用例（真组件或真路由断言触发人工请求，自动路径仍 `local_complete`）。

### 945 · 人工停用账号未被复查；UI 恢复直写 active

- 实测：`manualBefore=disabled manualAfter=disabled permanent=active requests=["/profile/p/94502"] checked=1 restored=1`——真实人工停用账号没被恢复，反而把永久注销待确认写成了 active，两类未分流。
- 另一路：`SourceManagerModal.vue:37-43,189-194` 的「恢复」仍直接 PATCH active，无复查调用。
- 要求：复查只处理**人工停用**的归档账号（`GM-238` 可信恢复语义），永久注销必须保持归档；UI 恢复入口经复查决策，不再直写。
- 用例：两类账号同批复查，人工停用恢复、永久注销保持；UI 入口用例断言不直写 `active`。

## 3. 技术出口

1. 五条目标用例单跑 `fail 0`（含新增反例）；
2. `tests/integration/b12/**`、`tests/unit/b12/**` 全跑 `fail 0`；
3. 串行全量 `node --test --test-concurrency=1 --test-reporter=tap` → `fail 0`（偶发项 3 次单跑记录）；
4. `npm run build` → exit 0；
5. 12 个代码后缀无 `>20000 B`；
6. 四校验器末行 PASS；
7. `node tools/export-contract.mjs --seqs 832,833,884,907,945 --out <tmp>` → `missing=0`。

## 4. 交付

`artifacts/B12/m2-build-fix-r4.md`：逐 seq 一节写完再写下一节（禁一次性憋完）。每节：

- 阻断复现（引用二审实测，自己复跑一次）
- 改的文件:行 + 为什么这是根因（不是加一层判定）
- 新增反例用例名 + 红态输出 + 绿态末行
- 反证点

末段：§技术出口表；显式声明未新增 `extends`／未登记状态／无兼容层；末行 `seq=<n>/5 gate=<PASS|FAIL>`。

报告末尾逐条表态：本次改法未违反最高要求第 2—5 项。
