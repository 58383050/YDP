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
# 任务：B12 M2 整改 r5（终局二审 r4 四条阻断）

BATCH=B12
SEQ=832,884,907,945
MUTATE=src/server/http/routes.js,src/server/library/renamer.js,src/server/cover/routes.js,src/server/cover/generator.js,src/server/download/deferred-request.js,src/server/download/repository.js,src/server/download/domain.js,src/server/download/service.js,src/server/main.js,src/server/account-health/routes.js,src/server/artist-panel/query.js,src/web/App.vue,src/web/artist-panel/SourceManagerModal.vue,tests/**,artifacts/B12/m2-build-fix-r5.md

允许写：上述清单内文件；其余目录只读；不提交。账目由主控回填。若发现必须动清单外文件：报告里写「需扩范围：文件:行 + 为什么清单内文件无法承载」然后停下。

## 1. 判据来源（必读原文）

> `artifacts/B12/review/m2-r4-second.md` 末行 `M2_R4_SECOND_END: closed=1/5 fail=4 warn=5`：833 已闭合，832／884／907／945 四条未闭合（F-01…F-04）。下面每节是该报告指向的探针与实测，逐条读原文再复跑，不要只看本摘要。

> 探针目录 `D:/tmp/b12-m2-r4-second/variant`，每条的探针文件名在各节写明。共同要求：不许只让自己写的用例转绿，四个反例路径都要能独立复现红态。

## 2. 四条阻断（事实与验收面）

### 832 · F-01 第二个旧目录事先缺失时的半批搬移

> 报告实测：`tests/unit/b12/832-missing-source.test.mjs` 在「第二个画师旧目录保存前已缺失、目标空闲」时输出 `ENOENT ... scandir ... other-old`，库中首个画师 `name=旧名 stored=旧名`，磁盘 `dirs=["occupied-target","新标准名"] oldPathExists=false`，`not ok 4`。报告判定这与上一轮阻断是同一条半批搬移路径（`src/server/http/routes.js:90–101` 预检＋顺序搬盘；`src/server/library/renamer.js:35–53` 在缺源时不执行后续操作；`:69–88,114–141` 的回退只覆盖当前一个画师）。

验收面：一批改名在任一画师任何阶段失败时，磁盘上不得留下该批其他画师的已搬目录；库与磁盘三者（`artist_folder.rel_path`、磁盘目录、图片字节）保持一致。反例须含：第二个目标被占用（已过的）、第二个旧目录事先缺失（本轮新增，必须让报告里的探针转绿）。

### 884 · F-02 导入等待期把健康缓存也判成不可用

> 报告实测：`tests/integration/b12/884-import-hit.test.mjs` 先正常生成封面，随后进入导入等待，再 GET 同一封面 → `importPending=true http=404 fullyDecodes=false sourceFetches=1`，`not ok 1`；只回退生成器则为 `http=200 fullyDecodes=true sourceFetches=1`。报告指认 r4 在读取健康缓存之前就判导入等待并直接返回不可用（`src/server/cover/routes.js:33–43 → src/server/cover/generator.js:196–210`），而导入等待只应阻止新生成。

验收面：导入等待期间，已落盘且可完整解码的缓存在 GET 下仍按命中返回 200；未生成的封面在等待期不触发新抓取。两条路径各有一条用例，`884-corrupt-cover-rebuilds.test.mjs` 与 `884-import-hit.test.mjs` 均须绿。

### 907 · F-03 重启后持久等待记录丢失 force

> 报告实测：`tests/integration/b12/907-restart-force.test.mjs` 用真实 429、SQLite、原图与两个生产下载域实例；新实例启动并消费等待记录后输出 `waiting=false tasks=1 originalIntact=true`（期望 2），`not ok 2`。报告指认 `force` 只存于工厂实例内存（`src/server/download/deferred-request.js:9,28,48–56`），持久记录无该字段（`repository.js:250–294`），启动恢复（`main.js:394 → domain.js:127–130`）随后走普通 `local_complete` 并由 `service.js:236` 删除等待行。

验收面：进程重启后，人工 `force` 意图仍然成立——恢复时产生新下载任务，不因记录被消费而成 `local_complete`；原图字节不变（GM-287 不误覆盖）。同实例内 429 后恢复的既有用例保持绿。

### 945 · F-04 人工停用账号在来源管理里显示「正常」、无复查按钮

> 报告实测：`tests/integration/b12/945-real-panel.test.mjs` 真实停用 POST + GET `/api/artist-panel`，把响应交给生产 SFC 渲染：人工停用 94501 得 `identity=active health=disabled displayed=正常 review=0`；永久注销已归档对照 94502 得 `identity=archived health=active displayed=已归档 review=1`，其端点回 `checked=0`。报告指认前端与后端对「复查资格」用了不同状态（`account-health/routes.js:29–65` 写健康状态；`artist-panel/query.js:34–50 → src/web/App.vue:43–49 → SourceManagerModal.vue:26,38–50` 只按身份状态显示归档／复查；`http/routes.js:187–196` 复查资格看健康 `disabled`）。

验收面：人工停用账号在来源管理里显示为「已归档」类状态并可发起复查；永久注销待确认账号不因复查被写成 active（保持原身份状态）。前端显示资格与后端复查资格同源，不得各判一套。两条反例各有一条前端渲染断言。

## 3. 技术出口

1. 四条目标用例单跑 `fail 0`，含报告给出的四个探针路径；
2. `tests/integration/b12/**`、`tests/unit/b12/**` 全跑 `fail 0`；
3. 串行全量 `node --test --test-concurrency=1 --test-reporter=tap` → `fail 0`；
4. `npm run build` → exit 0；
5. 12 个代码后缀无 `>20000 B`；
6. 四校验器末行 PASS；
7. `node tools/export-contract.mjs --seqs 832,884,907,945 --out <tmp>` → `missing=0`。

## 4. 交付

`artifacts/B12/m2-build-fix-r5.md`：逐 seq 一节写完再写下一节。每节：

- 阻断复现（引用报告实测，自己复跑一次并贴末行）
- 动到的文件:行 + 为什么这是根因（不是加一层判定）
- 新增／调整的用例名 + 红态输出 + 绿态末行
- 反证点：报告点名的反例路径各自如何被这条用例钉住

末段：§技术出口表；显式声明未新增 `extends`／未登记状态／无兼容层；末行 `seq=<n>/4 gate=<PASS|FAIL>`。

报告末尾逐条表态：本次改法未违反最高要求第 2—5 项。
