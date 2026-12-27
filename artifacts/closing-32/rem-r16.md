# CLOSING-32 整改 r16（仅 F-12）

## 候选与范围

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r16.md`，只处理其 **F-12** 的两项回归与同类。判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」），本报告末尾逐条表态。未执行 git 提交。

本轮写入：`src/server/account-health/page-identity.js`（实现）、`tests/unit/account-health/155-notice-attribution.test.mjs`（扩用例）、`tests/integration/b03/155-homepage-notice-vocabulary.test.mjs`（扩用例）、三份账目（`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B03/rule-table.md`）、本报告、`rows-update-r16.json`、`build-rows-update-r16.py`、`contract-snapshot-rem-r16.json`、`rem-r16-*.log`、`_repro-r16.ps1`、`_repro-r16-red.mjs`。

## F-12 的两项回归与根因

| 独立样本 | 期望 | 整改前实际 | 根因 |
| --- | --- | --- | --- |
| `artistCoordinateAdjectives`：`Temporarily unavailable for detailed, full color portrait commissions.` | 恢复 | `uncertain / disabled / 1703196800000` | r15 的 `COMPLEMENT_BREAK` 把逗号一律当子句边界，补语只取到 ` for detailed`，词数组 `["detailed"]`，无服务名词 → 判站点告示 |
| `siteCoordinatedApiRequests`：`Temporarily unavailable for API and browser requests.` | 复检 | `success / active / 0` | 接口词判据只看两义名词左侧**紧邻的一个词**；词数组 `["api","and","browser","requests"]` 的 `head=3`，左侧紧邻是 `browser` → 判接稿范围 |

两项同属一条链：`page-identity.js` 告示归属 → `probe-verdict.js:98`（`isNormalHomepage` 不通过即 `not_normal_homepage`）→ `probe-runner.js` 恢复账号或保持停用。

红态（先于实现，实际运行输出）：

- `node --test --test-concurrency=1 tests/unit/account-health/155-notice-attribution.test.mjs` → 退出 1：`155/F-12 并列修饰语的逗号不切断接稿补语，并列接口修饰语仍是站点请求` 在 `commaCoordinatedAdjectives` 上失败，实测 `uncertain`、期望 `success`。
- `node --test --test-concurrency=1 tests/integration/b03/155-homepage-notice-vocabulary.test.mjs` → 退出 1，`tests 1 / pass 0 / fail 1`：该用例在 `artistCommaCoordinatedAdjectives` 处失败，实测 `uncertain`、期望 `success`。
- `node artifacts/closing-32/_repro-r16-red.mjs`（把两处改动在临时副本里还原成 `review-r15.md` 所述旧条件）实测：接稿说明 `old=false new=true`，站点告示 `old=true new=false`，两例控制组旧新一致（`rem-r16-red-repro.log`）。回归可归到这两处判据表达，不是别处的连带影响。

## 修复

**`src/server/account-health/page-identity.js`（告示归属的唯一实现点）**

1. **逗号只在「另起子句」处结束补语**（`:94-99`、`:133-151`、`:175-176`）：
   - 删除 `COMPLEMENT_BREAK`，补语捕获按 `CLAUSE_BREAK`（句末标点、分号/冒号、竖线、破折号、换行、左括号）结束（`:99`）。逗号本来就不是主语与状态之间的边界（`:79-80`），这里与之一致。
   - 新增 `clauseComplement()`（`:143-151`）：按逗号分段，逐段看逗号后的分段是否含**谓语**；第一处命中即在此之前截断，否则整段保留。谓语用限定助动词/系动词封闭词类（`:133-138`），按词形精确匹配（`isometric` 不是 `is`）。
   - `isArtistScope()` 先过 `clauseComplement()` 再判归属（`:176`）。
   - 结果：`for detailed, full color portrait commissions` 的逗号是并列修饰语，补语不截断，`commissions` 仍在词数组内；`for maintenance, work will be completed shortly` 的后段含 `will`，仍在逗号处截断，`work` 不并入前一句的 `for` 补语。
2. **接口词按两义名词左侧修饰区判定**（`:156-160`）：`namesInterfaceTarget()` 的首个判据由「`head-1` 单个词是接口词」改为「`head` 之前任一修饰词是接口词」。`for` 补语从 `for` 之后开始，`head` 之前的词都属于同一名词短语的修饰区，并列修饰语（`API and browser requests`）因此也在判据内。`commissions`/`hire`/`orders`/`trades` 的更早返回不变（`for Discord server icon commissions` 仍判接稿），介词短语宾语中心词的第二判据不变（`requests to our server`）。

两处改动都只落在 `isArtistScope()` 的同一调用链内，没有新增导出面、模块或状态持有者。

## 可运行复现（`review-r16.md` 原脚本）

原样执行 `review-r16.md` 的 PowerShell（只替换 r9 夹具的样本），退出 0，`tests 5 / pass 5 / fail 0`，逐例登记 D 站 `db-3` 的已保存主页 `/users/123`，停用后推进 30 天：

| 样本 | 期望 | 实测 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `artistCoordinateAdjectives` | 恢复 | `success / active / 0` |
| `artistAdjectivesWithoutCommaControl`（仅删逗号） | 恢复 | `success / active / 0` |
| `siteCoordinatedApiRequests` | 复检 | `uncertain / disabled / 1703196800000` |
| `siteApiRequestsControl`（仅删 `and browser`） | 复检 | `uncertain / disabled / 1703196800000` |
| `siteMaintenanceCommaControl`（r15 原反例） | 复检 | `uncertain / disabled / 1703196800000` |

日志：`rem-r16-repro-review.log`（脚本 `_repro-r16.ps1`）。

## 同类排查与定向复验

- 自查矩阵 13 例（`isNormalHomepage` 层）：并列修饰语的接稿说明（`for character design and illustration work`、`for portrait requests from returning clients`、`for custom illustration commissions, thanks for understanding`、`for commissions, orders and trades`）均恢复；并列接口修饰语（`API and browser requests`、`browser and API requests`、`API, REST and GraphQL requests`、`network and API requests`）、介词短语与并列子句（`requests to our server, and to the API`、`for maintenance, the site will be back soon`）均保持复检。`BAD=0`。
- 历史矩阵回归：`_repro-r15-matrix.mjs` 71 例 `BAD=0`；`_repro-r14-matrix.mjs` 8 例 `BAD=0`；`_repro-r13-matrix.mjs` D 站 6 例 + P 站 8 例 `BAD=0`。
- 定向串行：`tests/unit/account-health` 4 个文件 + `tests/integration/b03` 38 个文件，退出 0，`tests 128 / pass 128 / fail 0`（`rem-r16-targeted.log`）。

## 独立门禁（本轮实测）

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3283 / pass 3282 / fail 0 / cancelled 0 / skipped 1`，`775810.647 ms` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行，`已实现 151 / 未实现 30 / 待依赖 15`） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0`，实现 14324 B，两份测试 9331 B 和 7818 B |

体积按派单检查 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`；无后缀过滤时测得 103 个超限文件（101 PNG、2 JSON），与 `review-r16.md` 所记一致。

全仓命令的两次实测（同一命令、同一工作树）：

- 首次运行未把 ripgrep 放进 `PATH`，`artifacts/B06/m1/occupancy-zero-reader.test.mjs` 以 `spawnSync rg ENOENT` 失败，汇总 `tests 3283 / pass 3281 / fail 1 / skipped 1`，退出 1（`rem-r16-full-test-norg.log`）。该用例只做源码检索，不涉及本轮改动；把 ripgrep 15.2.0 放进 `PATH` 后单独复跑通过。
- 上表为带 ripgrep 的重跑结果：退出 0，`fail 0`。测试数较 `review-r16.md` 的 3282 多 1 条，即本轮新增的单元用例；唯一跳过项为 `r5 B1 监听不过`（全部候选口被本机占用，环境不可构造），与基线一致。

## 账目

- `rows-update-r16.json`（`build-rows-update-r16.py` 生成，幂等）→ `apply-rows.py rows-update-r16.json` 同步写回 `artifacts/B03/fill.json` 与 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`（556 行，数据 555 行），再由 `node tools/export-batch-table.mjs B03` 再生 `artifacts/B03/rule-table.md`（196 条）。
- 动到的 seq：148（G-CAND-155）、156（G-CAND-163）、158（G-CAND-165）。`loc`/`plan` 里转述该判据的整段同步改写为「接口词作两义名词的修饰语（含并列修饰语）…；逗号只在后接带谓语的新子句时结束补语…」；`ev` 追加 F-12 r16 的单元与集成用例。
- 锚点：`isNormalHomepage` 因新增子句截断函数由 `page-identity.js:196-207` 下移到 `:218-229`，三行 `loc` 同步，账目里已无 `196-207` 残留。
- 三载体逐字段核对：`fill.json` 与 `rows-update-r16.json` 的 `id`/`loc`/`plan`/`ev`/`status` 全等；CSV 三行含同一文本与锚点；`rule-table.md:38,46,48` 仍对应 G-CAND-155/163/165。B03 分布不变（151/30/15）。
- 归属快照：`contract-snapshot-rem-r16.json`，521 模块、seq 373/30、31 个状态持有者，与 r15 快照逐键一致；唯一差异是 `page-identity.js` 的 `bytes`（13163 → 14324），导出面、import 边与状态持有者不变。

## 五项逐条表态

1. **功能完整**：两项回归各有可运行证据——单元 `tests/unit/account-health/155-notice-attribution.test.mjs:114-146`（5 例接稿说明 + 5 例站点告示，含两项控制组）、集成 `tests/integration/b03/155-homepage-notice-vocabulary.test.mjs:95-109`（真实停用链：回环 HTTP、临时库、30 天推进、访问 `/users/123`、状态与复检断言）、`review-r16.md` 原脚本 5/5、`_repro-r16-red.mjs` 的旧/新对照。seq 148/156/158 的 `ev` 已登记本轮用例；G 行终态仍随全批次收口第二段执行。
2. **模块化**：只改 `isArtistScope()` 调用链内的两个判据与一个私有辅助函数；`clauseComplement`/`CLAUSE_PREDICATE` 不导出，无新增公开面。没有新增 `extends`、模块或状态持有者（快照 31 个不变）；新逻辑是纯函数（输入字符串 → 输出字符串），不碰外部状态。归属快照与 r15 仅 `bytes` 不同，依赖方向未变。单文件 14324 B < 20000 B，未按功能拆分也无必要。
3. **禁止补丁套补丁**：删掉 r15 的 `COMPLEMENT_BREAK` 常量而不是在其上再叠一层例外；同一判据只有一处实现（`clauseComplement` 与 `namesInterfaceTarget`），没有第二套权威实现、覆写链或兼容层。账目是改写转述与追加证据，不是后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：`clauseComplement` 与 `CLAUSE_PREDICATE` 只被 `isArtistScope` 调用，`isArtistScope` 只被 `pageUnavailable` 调用，`pageUnavailable` 只被 `isNormalHomepage` 调用——生产路径唯一且可达；没有无调用方的公开面、没有对上层已保证的不变量重复校验、没有不可达分支、没有为「以后可能」写的回退。逗号分段的边界（第一处含谓语的分段之前）对任意输入都有定义。
5. **必须留下良好的修改空间**：两处改动各自只动一个判据表达，改一个语义词（逗号是否切段、接口词修饰区宽度）只改一处；`CLAUSE_PREDICATE` 是唯一的谓语词表，`INTERFACE_WORDS` 仍是唯一的接口词表，没有把同一事实写到多处。账目文本由 `build-rows-update-r16.py` 单点生成，三载体一次同步。
