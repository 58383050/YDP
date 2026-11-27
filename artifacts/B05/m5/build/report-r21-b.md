# B05 M5 施工 · 二审 r10 反例 B 整改报告（r21-b）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝一审核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（一审全量、二审全量与增量均须判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

本单只处理反例 B（整批成功后还有未读轮）。C 未做，另派。

## 1. 反例与判据

二审 r10 §B 原文（`artifacts/B05/review-m5/B05M5-build-second-r10.md:92-100`）：

```text
25-rounds {"version":"r17","delivered":[1..20],"reads":[["since",1,0,20]],"cursor":"20","stillUnread":[21,22,23,24,25]}
判定 FAIL。尾轮自身也未交付。§2.6 明定整批成功并推进后继续下一批。最高要求 1。
```

规则原文（`artifacts/B05/m5/r9-reconstructed.md:684`，第 ③ 条）：「整批成功且 nextCompletedSeq > c 才继续下一批。」

反例 B 消失的唯一标准：游标 0、同画师 25 个已完成轮、此前事件均未达、仅送尾轮事件、所有视图应用成功 → 25 轮全部交付（1—25 各一次），游标到 25，`stillUnread` 为空。

## 2. 改前红（原始 stdout）

探针 `artifacts/B05/m5/build/probe-r21-b.mjs`（30 行；`fetchSince` 按 `completedSeq > 游标` 升序 LIMIT 20 返回，与 `src/server/similarity/repository.js:181-192` 的 `listCompletedRoundsAfter` 同语义）：

```text
$ node artifacts/B05/m5/build/probe-r21-b.mjs
25-rounds {"delivered":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],"reads":[["since",1,0,20]],"cursor":"20","stillUnread":[21,22,23,24,25]}
PROBE RED
EXIT=1
```

落盘 `artifacts/B05/m5/build/probe-r21-b-red.txt`。与二审输出逐字段一致：delivered 1—20、一次 since、游标 20、未读 21—25。

## 3. 改法

唯一改动文件：`src/web/waterfall/similarity-session.js`（11866 B → 12892 B）。

- `:15-16` 新增 `BATCH_LIMIT = 20`：取数面 LIMIT 的唯一字面，同时是「本批是否取满」的判据来源。
- `:173-200` `flushForArtist` 的 ② 段由「单批一次」改为「循环续批」：整批逐轮提交成功后按同一游标语义取下一批，直到该画师无升序未读轮。
- `:201-203` 事件兜底判据由「最后一批为空」改为「本次 flush 未取到任何批次」（`sawRounds`），语义不变，不新增路径。

终止条件只有三条：`rounds.length === 0`（无未读轮）、`rounds.length < BATCH_LIMIT`（已到列表末尾）、`cursorOf(artistId) > cursor` 为假（本批无新提交，再取只会得到同一批）。`failed`/`aborted` 一律立即 `return`。

无新增导出面、无新增模块级可变状态（`BATCH_LIMIT` 是数值常量）、无 `extends`、无第二条推进路径：续批接在既有 `flushForArtist` 的批次循环上，`flush` 仍是唯一公开入口。

### 3.1 与 `684` 整段逐句表态

| 原句 | 表态 |
|---|---|
| 唯一补取/消费路径＝`session.flush({artistId, roundId?})`，不设第二条推进路径 | 不冲突。续批在 `flushForArtist` 内部，仍是 `flush` 唯一入口。 |
| ① 无游标⇒取基线（rounds=[]＋当前最大 completedSeq）只写游标、不回放 | 不冲突。续批只在「有游标」分支跑；基线分支（`handleSelectionChanged`）未改。 |
| ② 有游标 c⇒**循环**取升序 `completedSeq > c` 的批次，逐轮按序「范围判据⇒GET 核对⇒完成动作」，每轮成功后才推进到该轮 completedSeq | 不冲突，且是整改的直接依据：原文写的就是「循环取…的批次」，改前只取了一批，属实现不足。 |
| 任一轮失败或未提交 ⇒ 立即停止，游标停在最后一个成功的 seq，其后的轮（含序号更大者）一律不处理 | 不冲突。`failed`/`aborted` 直接 `return`；整批含 `skipped` ⇒ 游标不推进 ⇒ 循环在 `cursorOf > cursor` 处终止，不再取后续批次。 |
| ③ 整批成功且 nextCompletedSeq > c 才继续下一批 | 不冲突，但**不写成独立判定**，理由见 §3.2。 |
| 游标只推进到「升序未读列表中已连续处理完的最大 seq」 | 不冲突。游标推进仍只发生在 `consumeRound` 成功提交处（`:157-161`）；续批不碰游标，只按推进后的游标取下一批，故仍是「连续处理完的最大 seq」。 |
| 「连续」按升序列表位置判定、不按数字差 1 判定 | 不冲突。续批用 `completedSeq > 游标` 的升序列表位置，不比较数字差。 |
| 绝不按 max(旧,新) 越过未处理的更小 seq——seq5 失败、seq6 成功 ⇒ 游标仍 < 5 | 不冲突。用例 `684 续批不越过更小未提交 seq`：21 失败 ⇒ 游标停 20，22—25 不交付。 |
| 重连补 5 后 6 已被游标判为已处理，完成动作只执行一次 | 不冲突。`consumedOf` 判重未改；用例 `684 续批以游标推进为终止条件` 断言同一轮只交付一次。 |
| 游标只是 completedSeq 高水位，不是轮状态、不是第二完成权威；完成事实仍读 017 | 不冲突。续批只用游标做取数下界，完成判定仍是 `fetchRound` 的 `status === 'completed'`。 |

### 3.2 为什么 `nextCompletedSeq > c` 不落成一条独立 `if`

取数面契约（`src/server/similarity/repository.js:172-192`）：`rounds` 是 `completed_seq > afterCompletedSeq` 的升序行，`nextCompletedSeq = rows[rows.length-1].completed_seq`（无行时回退 `max ?? after ?? 0`）。因此「本批非空且整批提交成功」时 `nextCompletedSeq > c` **恒真**——独立判定是不可达分支，写它就是第 4 条点名的「对上层已保证的不变量重复校验／写不可达分支」。该义务由「整批成功」这一前置条件承载，注释 `:175-179` 写明这层等价关系，未把同一事实表示两处（第 5 条）。

保留的 `cursorOf(artistId) > cursor` 不是同一条复检：它是循环自身的终止条件（本批全 `skipped` 时游标不动，必须停），已由 `684 续批以游标推进为终止条件` 用例钉住——删掉它即死循环。

## 4. 改后绿（原始 stdout）

```text
$ node artifacts/B05/m5/build/probe-r21-b.mjs
25-rounds {"delivered":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25],"reads":[["since",1,0,20],["since",1,20,20]],"cursor":"25","stillUnread":[]}
PROBE GREEN
EXIT=0
```

落盘 `artifacts/B05/m5/build/probe-r21-b-green.txt`。判据三项（25 轮各一次、游标 25、未读为空）全中；第二次 `since` 从 20 起，无多余请求。

## 5. 删掉续批后反例是否复现

`artifacts/B05/m5/build/mutant/` 放一份删掉续批的副本（`if (rounds.length < BATCH_LIMIT) break; if (!(cursorOf(artistId) > cursor)) break;` → `break;`），同组探针与用例跑该副本：

```text
$ node artifacts/B05/m5/build/mutant/684-mutant-check.mjs
delivered=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20] cursor=20
✖ 684 mutant: 25 rounds
ℹ tests 1 / pass 0 / fail 1
```

```text
$ node --test artifacts/B05/m5/build/mutant/684-batch-continuation-mutant.mjs
✖ 684 整批成功后继续下一批：游标 0、25 轮、仅尾轮事件 ⇒ 1—25 全交付、游标 25、无未读
✖ 684 续批仍逐轮按序提交：第二批中途一轮未完成即停，游标停在最后成功者
✔ 684 续批不越过更小未提交 seq：seq21 失败后 seq22—25 一律不处理
✔ 684 批次取不满不续取：只剩 3 个未读轮时只读一次
✖ 684 续批以游标推进为终止条件：读面重复返回同一轮时不死循环
ℹ tests 5 / pass 2 / fail 3
```

落盘 `mutant-red-r21-b.txt`、`mutant-real-tests-red-r21-b.txt`。删掉续批 ⇒ 反例 B 精确复现（1—20、游标 20、未读 21—25）。两条仍绿的用例钉的是别的义务（不越序、不多读），不是同一条断言的重复表示。

## 6. 用例（`tests/unit/waterfall/684-batch-continuation.test.js`，5093 B，文件名 seq 前缀）

| 用例名 | 钉的义务 | 实现位置 |
|---|---|---|
| `684 整批成功后继续下一批：游标 0、25 轮、仅尾轮事件 ⇒ 1—25 全交付、游标 25、无未读` | 反例 B 本体 | `similarity-session.js:181-200` |
| `684 续批仍逐轮按序提交：第二批中途一轮未完成即停，游标停在最后成功者` | 续批不越过失败轮 | `similarity-session.js:193-197` |
| `684 续批不越过更小未提交 seq：seq21 失败后 seq22—25 一律不处理` | 第 684 行「绝不按 max(旧,新) 越过」 | `similarity-session.js:196` |
| `684 批次取不满不续取：只剩 3 个未读轮时只读一次` | 不空转、不多读 | `similarity-session.js:198` |
| `684 续批以游标推进为终止条件：读面重复返回同一轮时不死循环` | 循环终止条件 | `similarity-session.js:199` |

改前红态可复现：前两条与最后一条在变异体上红（§5）；改前实现等价于该变异体（单批）。

## 7. 全量 `node --test` 末四行

```text
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 35465.214
```

完整计数 `tests 1230 / pass 1229 / fail 0 / skipped 1`，输出 `artifacts/B05/m5/build/gate-node-test-r21-b.txt`。改前基线 1225 条，本次新增 5 条用例。

附带说明：中途一次全量跑出现 `tests/integration/waterfall/snapshot-scope.test.js` 单例 `bad port` 失败；该文件单独复跑 2/2 pass，属并行端口竞争，与本次改动无关（该文件不 import 会话模块）。最终一轮全量为 0 fail。

## 8. gate 与结构自证

```text
CODE_COUNT=0                                  # src,tests 内 .js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html >20000 B
SESSION_BYTES=12892 / TEST_BYTES=5093         # 均 < 20000
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=1097
SNAPSHOT modules=231 seq=29/30 missing=2      # missing seq: 124,125（机检判不涉及）
```

逐项自证：

1. **功能完整**：反例 B 判据三项由 §4 stdout 与 5 条用例名钉住；seq 684 原有 8 个用例文件全绿，未丢覆盖。
2. **模块化**：依赖仍单向 `session → model/api`，未新增 import；无 `extends`；无新增模块级可变状态；`similarity-session.js` 12892 B < 20000 B；新用例纯 stub，不碰 DOM。
3. **禁止补丁套补丁**：未新增文件、未加旁路或兼容层；续批是 ② 段同一循环的边界修正，`flushForArtist` 仍是唯一补取/消费实现。
4. **禁止给不存在的东西加判定**：未新增公开面；不把 `nextCompletedSeq > c` 写成不可达 `if`（§3.2）；无「以后可能」的回退分支；保留的唯一守卫有对应红态用例。
5. **修改空间**：改动集中在一个函数的一段循环（+1 常量、+6 行），无跨模块连带；「是否还有下一批」的表示只有循环自身的终止条件，未与 `nextCompletedSeq` 并列成两处。

## 9. 未做（按派单边界）

- 反例 C（单次广播重复交付）未处理，另派。
- 未动 `WaterfallPage.vue`、`src/web/shell/`、`dist/`、e2e 脚本；未提交、未打 tag。
