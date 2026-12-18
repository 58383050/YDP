# CLOSING-32 整改 r17（仅 F-12）

## 候选与范围

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r17.md`，只处理其 **F-12** 的两项回归与同类。判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」），本报告末尾逐条表态。未执行 git 提交。

本轮写入：`src/server/account-health/page-identity.js`（实现）、`tests/unit/account-health/155-notice-attribution.test.mjs`（扩用例）、`tests/integration/b03/155-homepage-notice-vocabulary.test.mjs`（扩用例）、三份账目（`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B03/rule-table.md`）、本报告、`rows-update-r17.json`、`build-rows-update-r17.py`、`contract-snapshot-rem-r17.json`、`rem-r17-*.log`、`_repro-r17-probe.mjs`、`_repro-r17-matrix.mjs`、`_repro-r17-red.mjs`。

## F-12 的两项回归与根因

| 独立样本 | 期望 | 整改前实际 | 根因 |
| --- | --- | --- | --- |
| `siteMaintenanceWorkResumes`：`Temporarily unavailable for maintenance, work resumes shortly. Please try again later.` | 复检 | `success / active / 0` | r16 用封闭助动词/系动词词表（`CLAUSE_PREDICATE`）判「逗号后是否另起子句」。`resumes` 是词汇动词，不在表内，补语保留为 ` for maintenance, work resumes shortly`，`head=work`，被读成接稿范围 |
| `artistDiscordServerIconDesignRequests`：`Artist profile. Temporarily unavailable for Discord server icon design requests. Existing clients can still contact me.` | 恢复 | `uncertain / disabled / 1703196800000` | r16 把接口词判据从「紧邻 head 的一个词」扩大到「head 之前任一修饰词」。`server` 修饰的是复合修饰语里的 `icon`，却因位于 head 左侧被当成请求去向 |

两项同属一条链：`page-identity.js` 告示归属 → `probe-verdict.js:98`（`isNormalHomepage` 不通过即 `not_normal_homepage`）→ `probe-runner.js` 恢复账号或保持停用。

红态（先于实现，实际运行输出）：

- `node --test --test-concurrency=1 tests/unit/account-health/155-notice-attribution.test.mjs` → 退出 1，`tests 4 / pass 3 / fail 1`：`155/F-12 词表外的谓语仍另起子句，复合修饰语里的接口词不是请求去向` 在 `discordServerIconDesignRequests` 上失败，实测 `uncertain`、期望 `success`。
- `node --test --test-concurrency=1 tests/integration/b03/155-homepage-notice-vocabulary.test.mjs` → 退出 1，`tests 1 / pass 0 / fail 1`：同一用例在 `artistDiscordServerIconDesignRequests` 处失败，实测 `uncertain`、期望 `success`（`rem-r17-red-integration.log`）。
- `node artifacts/closing-32/_repro-r17-probe.mjs`（整改前）实测 `BAD=2`：维护样本 `success`（期望 `uncertain`）、图标设计请求 `uncertain`（期望 `success`）；两例控制组（`work will resume shortly`、`Discord icon design requests`）整改前即正确。
- `node artifacts/closing-32/_repro-r17-red.mjs` 把 r16 的两处判据在临时副本里还原（谓词词表、`head` 左侧任一接口词），实测维护样本 `r16正常主页=true`（应 `false`）、图标设计请求 `false`（应 `true`），两例控制组与候选一致，`BAD=2`（`rem-r17-red-repro.log`）。回归可归到这两处判据表达，不是别处的连带影响。

## 修复

**`src/server/account-health/page-identity.js`（告示归属的唯一实现点）**

1. **新子句判据改为「名词短语后面还能接什么」**（`:143-166`）：删除 `CLAUSE_PREDICATE` 谓词词表（原 `:133-138`），新增 `startsNewClause()`。服务名词后接介词短语（`requests from returning clients`）、并列连词或并列的另一个服务名词（`commissions, orders and trades`）、或就此结束时，它仍是 `for` 补语的中心词；直接接别的词（`work resumes shortly`、`work resumed shortly`、`work will be completed shortly`）时这个名词短语到此为止，它是新子句的主语。`clauseComplement()` 改为逐段调用该判据，命中即在逗号处截断。
   - 判据只用封闭词类（介词表、并列连词表）与服务名词词汇，不列谓语词表：`resumes`/`resumed`/`returns` 都不必登记，审核 r17 第 1 项回归因此闭合。
   - 服务名词之后的「别的词」不区分词性——只需回答「这个名词短语到此为止了吗」，与谓语的词形无关。
2. **接口词判据改为「修饰区并列块的末词」**（`:168-193`）：新增 `headsModifierChunk()`，`namesInterfaceTarget()` 的首个判据由「`head` 之前任一修饰词是接口词」改为「接口词本身是某个并列块的末词」——紧邻 `head`（`API requests`）或后面紧跟并列连词（`API and browser requests`、`REST, GraphQL and gRPC requests`）。复合修饰语内部的接口词（`Discord server icon design requests` 的 `server`）修饰的是复合词里的另一个名词，不是请求的去向。介词短语宾语中心词的判据不变（`requests to our server`）。
3. **服务名词判定单点**（`:133-136`）：新增 `isServiceNoun()`，`isArtistScope()` 的 head 查找与 `startsNewClause()` 共用，不再两处各写一遍 `ARTIST_SERVICE_NOUN || AMBIGUOUS_NOUN`。

两处改动都只落在 `isArtistScope()` 的同一调用链内，没有新增导出面、模块或状态持有者。`isNormalHomepage` 因新增辅助函数由 `:218-229` 下移到 `:238-249`。

## 可运行复现（`review-r17.md` 原脚本）

原样执行 `review-r17.md` 的 PowerShell（只替换 r9 夹具的样本），退出 0，`tests 5 / pass 5 / fail 0`，逐例登记 D 站 `db-3` 的已保存主页 `/users/123`，停用后推进 30 天：

| 样本 | 期望 | 实测 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `siteMaintenanceWorkResumes` | 复检 | `uncertain / disabled / 1703196800000` |
| `siteMaintenanceWorkWillResumeControl`（`will resume`） | 复检 | `uncertain / disabled / 1703196800000` |
| `artistDiscordServerIconDesignRequests` | 恢复 | `success / active / 0` |
| `artistDiscordIconDesignRequestsControl`（仅删 `server`） | 恢复 | `success / active / 0` |
| `siteCoordinatedApiRequestsControl`（r16 基线） | 复检 | `uncertain / disabled / 1703196800000` |

日志：`rem-r17-repro-review.log`。

## 同类排查与定向复验

- 自查矩阵 42 例（`_repro-r17-matrix.mjs`，只走公开分类入口）：新子句的词汇谓语（`work resumes`/`work resumed`/`work returns`/`the site will be back`/`commissions will resume`）、复合修饰语里的接口词（`server icon design`、`API icon design`、`endpoint design`）、并列块末词的接口词（`API and browser`、`browser and API`、`REST, GraphQL and gRPC`）、介词短语（`to our server`、`from this network`、`from Discord servers`）、逗号并列修饰语与服务名（`detailed, watercolor illustrations and commissions`、`detailed, commission based work`、`detailed, canvas texture commissions`、`commissions, orders and trades`、`sketch, line art, and full color commissions`）、head 在逗号前的保留（`portrait requests, work resumes shortly`）、r13/r14 基线，全部符合期望，`BAD=0`（`rem-r17-matrix.log`）。
- 历史矩阵回归：`_repro-r15-matrix.mjs` 71 例 `BAD=0`；`_repro-r14-matrix.mjs` 8 例 `BAD=0`；`_repro-r13-matrix.mjs` D 站 6 例 + P 站 8 例 `BAD=0`。
- 定向串行：`tests/unit/account-health` 4 个文件 + `tests/integration/b03` 34 个文件，共 38 个文件，退出 0，`tests 129 / pass 129 / fail 0`（`rem-r17-targeted.log`）。

## 独立门禁（本轮实测）

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3284 / pass 3283 / fail 0 / cancelled 0 / skipped 1`，`760179.455 ms` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行，`已实现 151 / 未实现 30 / 待依赖 15`） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0`，实现 15533 B，两份测试 11952 B 和 8967 B |

体积按派单检查 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。全仓最大三个代码文件为 19926 B、19912 B、19901 B，均未超限。

全仓命令的环境：首次运行未清除 `HTTP_PROXY`/`HTTPS_PROXY`（本机 127.0.0.1:7897 代理），`tests/integration/b12/831-member-php-p-api-verification.test.mjs` 与 835 的若干例经代理出网失败；清除三个代理变量后单独复跑 831 文件 7/7 通过，再按同一命令重跑全仓得上表结果。唯一跳过项为 `r5 B1 监听不过`（候选口 7911–7918 被本机现有代理占用，环境不可构造），与基线一致。测试数较 `review-r17.md` 的 3283 多 1 条，即本轮新增的单元用例。

## 账目

- `rows-update-r17.json`（`build-rows-update-r17.py` 生成，幂等）→ `apply-rows.py rows-update-r17.json` 同步写回 `artifacts/B03/fill.json` 与 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（556 行，数据 555 行），再由 `node tools/export-batch-table.mjs B03` 再生 `artifacts/B03/rule-table.md`（196 条）。
- 动到的 seq：148（G-CAND-155）、156（G-CAND-163）、158（G-CAND-165）。`loc`/`plan` 里转述该判据的整段同步改写为「接口词本身是修饰区某个并列块的末词…；服务名词后接介词短语、并列连词、并列服务名词或就此结束时才是补语中心词，接别的词即为新子句主语…」；`ev` 追加 F-12 r17 的单元与集成用例。
- 锚点：`isNormalHomepage` 由 `page-identity.js:218-229` 下移到 `:238-249`，三行 `loc` 同步，`fill.json`、`rule-table.md` 与矩阵中已无 `218-229` 残留。
- 三载体逐字段核对：`fill.json` 与 `rows-update-r17.json` 的 `id`/`loc`/`plan`/`ev`/`status` 全等；CSV 三行含同一文本与锚点；`rule-table.md` 仍对应 G-CAND-155/163/165。B03 分布不变（151/30/15）。
- 归属快照：`contract-snapshot-rem-r17.json`，521 模块、seq 373/30、31 个状态持有者，与 r16 快照逐键一致；唯一差异是 `page-identity.js` 的 `bytes`（14324 → 15533），导出面、import 边与状态持有者不变。

## 五项逐条表态

1. **功能完整**：两项回归各有可运行证据——单元 `tests/unit/account-health/155-notice-attribution.test.mjs:156-182`（5 例接稿说明 + 4 例站点告示，含两项控制组与三个并列修饰语守卫）、集成 `tests/integration/b03/155-homepage-notice-vocabulary.test.mjs:110-128`（真实停用链：回环 HTTP、临时库、30 天推进、访问 `/users/123`、状态与复检断言，29 例）、`review-r17.md` 原脚本 5/5、自查矩阵 42 例 `BAD=0`。seq 148/156/158 的 `ev` 已登记本轮用例；G 行终态仍随全批次收口第二段执行。
2. **模块化**：只改 `isArtistScope()` 调用链内的两个判据与三个私有辅助函数（`isServiceNoun`/`startsNewClause`/`headsModifierChunk`），均不导出，无新增公开面。没有新增 `extends`、模块或状态持有者（快照 31 个不变）；新逻辑是纯函数（词数组 → 布尔），不碰外部状态。归属快照与 r16 仅 `bytes` 不同，依赖方向未变。单文件 15533 B < 20000 B，未按功能拆分也无必要。
3. **禁止补丁套补丁**：删掉 r16 的 `CLAUSE_PREDICATE` 谓词词表与「任一修饰词」判据，换成按语法位置回答的两个判据，不是在旧条件上叠例外；同一判据只有一处实现（`startsNewClause` 与 `headsModifierChunk`），服务名词判定单点（`isServiceNoun`），没有第二套权威实现、覆写链或兼容层。账目是改写转述与追加证据，不是后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：`isServiceNoun` 只被 `startsNewClause` 与 `isArtistScope` 调用，`startsNewClause` 只被 `clauseComplement` 调用，`clauseComplement`/`headsModifierChunk`/`namesInterfaceTarget` 只被 `isArtistScope` 调用——生产路径唯一且可达；`headsModifierChunk` 的后继词在 `index < head` 下恒存在，不留不可达的回退分支；没有无调用方的公开面、没有对上层已保证的不变量重复校验、没有为「以后可能」写的回退。
5. **必须留下良好的修改空间**：两处改动各自只动一个判据表达——「名词短语后面还能接什么」只改 `startsNewClause`，「什么算修饰块末词」只改 `headsModifierChunk`；介词表 `PP_PREPOSITION`、并列连词表 `MODIFIER_JOIN`、服务名词判定 `isServiceNoun` 各自单点定义，没有把同一事实写到多处。账目文本由 `build-rows-update-r17.py` 单点生成，三载体一次同步。
