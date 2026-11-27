# 编码—一审—二审交接中继方案

## §0 目标、权威与硬要求落点
目标：把「编码 ↔ 一审 ↔ 二审」交接收成单一可执行中继。主控每轮只读一行 `RELAY` JSON，按 `next` 发下一棒；不读报告、不记链位置、不判 PASS/FAIL。推进：`advance=true` 且 `review2=full PASS` 且候选哈希与 review1 PASS 一致。

权威按 `AGENTS.md` §2：用户指令 → 06 裁决 → 09 补全 → 02 规则 → `BATCH_PLAN.csv`/既有报告。`AGENTS.md` §5 链型（全文 `ledger/README.md`:118-135）与 H1—H8 同为约束，本方案不覆盖任何一条；仅在两者同时成立处给出落点（§9-S1）。

H1→§2/§3.2（仅 full PASS 置 advance）；H2→§6.2/§8.2（唯一 `relay-exec`＋拒绝点）；H3→§6.1（单行状态含 `current/next/blocked/human_choice`）；H4→§3.1（自写 append-only 事件流，状态由产物重算）；H5→§5（`task+role+seat` 绑定，跨任务即拒）；H6→§4（单一阈值＋可复算判据）；H7→§3.2（review2 只认 review1 PASS 同哈希）；H8→§6.2/§8.2（argv 白名单，无开关，唯一入口）。

## §1 现状事实与失效边界
现状不是「主控不细心」，而是中继无状态机：每轮 11 个手工动作（派单头、范围块、resume、选启动器、三路径、轮询、通读报告、判 PASS、判下一棒、判记账、汇报）全靠记忆。

规模：`D:\tmp` 派单 1803、err 1586；B05/M5 一审报告 82、施工报告 86。既有机械只覆盖派单文本/范围：`check-dispatch --strict` 核五项、范围三判、13 词；`launch-gate` 只在 2 个启动器 spawn 前调用。它不判报告、会话、存活，不推进链。

E1 判活靠猜；E2 `gates.js`/`task-steps.js` 属 B04/B06 却写进 M5，方案、派单、两审全过；E3 自述当事实；E4 归因未核实；E5 FAIL 5/3/2/3/3 仍跑 30 余轮；E6 压缩后凭摘要复述；E7 Write 旁路可落派单且无 `PreToolUse`；E8 `--strict` 位置敏感；E9 28 个 `codex-*.cjs` 仅 2 个过闸。结论：须加状态机＋会话账＋候选账＋判活器；不得新增手维护第二表；不得要求旧派单/报告/会话重写。

## §2 状态机（Q1）
状态：`I_OPEN` 未交候选；`B_SUBMITTED` 已交施工；`R1_FULL` 首轮全量一审；`R1_FIX` 一审 FAIL 待整改；`R1_INC` 增量一审；`R1_PASS` 一审 PASS 且候选已绑定；`R2_FULL` 二审全量；`R2_FIX_ONE` 全量 FAIL=1；`R2_FIX_MULTI` 全量 FAIL≥2 或增量 FAIL；`R2_INC` 二审增量；`R2_INC_PASS` 增量 PASS 待补全量；`ADVANCE` 唯一推进终态。`BLOCKED(reason)` 是横切模式，不推进。[选择] 状态名与 `R2_FIX_ONE`/`R2_FIX_MULTI` 切分阈见 §9-S8。

| 当前 | 触发 | 下一 | 拒绝点 |
|---|---|---|---|
| `I_OPEN` | `RELAY_BUILD status=DONE` | `B_SUBMITTED` | 无报告/无哈希/`SCOPE_UNREPORTED` |
| `B_SUBMITTED` | `relay next` | `R1_FULL` | 已有任一 review1 事件→`ILLEGAL_EDGE`；首轮必须 full |
| `R1_FULL` / `R1_INC` | PASS / FAIL | `R1_PASS` / `R1_FIX` | 尾行缺失、哈希不符 |
| `R1_FIX` | 新 build 且哈希变 | `R1_INC` | 未变→`NO_CHANGE`；不得回 `R1_FULL` |
| `R1_PASS` | manifest 未变，`next_review2_mode` 决定 | `R2_FULL`（`full`）／`R2_INC`（`inc`） | manifest 变→回 `R1_INC`；review2 不得先于 review1 PASS |
| `R2_FULL` | PASS / FAIL=1 / FAIL≥2 | `ADVANCE` / `R2_FIX_ONE` / `R2_FIX_MULTI` | `fail` 须等于 `fails[]` 数；PASS 无阻断项 |
| `R2_FIX_ONE` | 新 build，哈希未变 / 已变 | `R2_FULL` / `R1_INC`（`next_review2_mode=full`） | 未变：直跑二审全量（`ledger/README.md`:125）；已变：先一次一审增量只为哈希绑定（H7），PASS 后仍回二审全量、不插二审增量。见 §9-S1 |
| `R2_FIX_MULTI` | build 且哈希变 | `R1_INC` | 未变→`NO_CHANGE` |
| `R2_INC` | PASS / FAIL | `R2_INC_PASS` / `R2_FIX_MULTI` | I4 增量资格不成立→强制 `R2_FULL` |
| `R2_INC_PASS` | 哈希未变 / 已变 | `R2_FULL` / `R1_INC` | 不得以增量 PASS 收口 |
| `ADVANCE` | 无 | 终态 | 再启动→`ILLEGAL_EDGE` |

`next_review2_mode` 是唯一分流字段，取值来源固定为**该 task 最近一条 `role=review2` 的 `RELAY_VERDICT` 事件**（不是刚收到的 review1 verdict，review1 PASS 时其 `fail` 恒为 0，不能作判据）：该 review2 事件 `fail≥2`→`inc`；`fail==1`→`full`；该 task 尚无任何 review2 事件（首轮）→`full`。取值在 `ingest` 收到 review1 PASS 时计算并写入 `R1_PASS` 事件，`transition` 只读该字段，不再二次推导。

四条入边因此都可达：①首轮 `B_SUBMITTED→R1_FULL→R1_PASS(mode=full)→R2_FULL`；②`R2_FULL(fail≥2)→R2_FIX_MULTI→R1_INC→R1_PASS(mode=inc)→R2_INC`；③`R2_FIX_ONE` 字节未变 `→R2_FULL`，字节已变 `→R1_INC→R1_PASS(mode=full)→R2_FULL`；④`R2_INC→R2_INC_PASS→R2_FULL`，若再 FAIL≥2 回到②（最近一条 review2 变为该次 full，`fail≥2`，故下一次 `R1_PASS` 仍取 `inc`），闭环。`R2_INC` 不再依赖「两轮之前」的隐式记忆，取值点写在事件里。

拒绝点四处：`relay next` 比对期望边，不符即 `ILLEGAL_EDGE`，不 spawn；`relay next` 见同 task 已有 `LAUNCH` 无 `EXIT` 的 pid→`ROUND_BUSY`（§4.4）；`relay ingest` 校验尾行/候选/会话，不符即 `VERDICT_REJECT`；`relay choose` 只收当前 `human_choice` 枚举 id，自由文本、`--force`、`SKIP_*`、环境变量一律 `ARG_REJECT`。不提供 `relay advance`。

FAIL 数不降闸门：`ingest` 每收一条 review1 verdict 即写 `FAIL_COUNT{round,fail}`。判定只取该 task **最近 3 条** `FAIL_COUNT`，按 `round` 升序记 `c1,c2,c3`；触发条件＝`c2>=c1 且 c3>=c2`（两次比较、三个值，无第二种读法）→ `BLOCKED(FAIL_NO_DECREASE)`，`next=human:choice`，只给 `STOP_AND_REPORT`/`RESCOPE_TASK` 两项；`human_choice` 之前不再 spawn 任何一棒。该口径下 E5 的 5/3/2/3/3 取末三条 `2,3,3`，`3>=2` 且 `3>=3` 成立，与「连跑 30 余轮未收敛」的事实一致。阈值与判据写在工具内（§9-S12），不由主控数、不由主控判。

与 `ledger/README.md`:118-135 逐条：首轮 full(:120)、一审 FAIL→增量(:121)、一审增量 PASS 直进二审(:121)、二审首轮 full(:122)、二审 FAIL→一审增量→二审增量循环(:123)、二审增量 PASS 补 full(:124)、FAIL=1 直跑二审全量(:125) 全部有边且可达。`:125` 的「直跑」＝「不插二审增量、直接回二审全量」；字节未变时完全照原文，字节已变时前置一次一审增量以满足 H7 同哈希绑定，见 §9-S1 与 U1。

## §3 状态来源、范围门与候选绑定（Q2、Q3、H7）
### 3.1 唯一来源与重算
唯一状态源：工具自写 append-only `artifacts/tools/relay/events.jsonl`。事件只存不可推导事实：`TASK_OPEN{base_ref}`、`SESSION_BOUND`、`LAUNCH{pid,started_at}`、`PROGRESS`、`EXIT{code}`、`BUILD_DONE{report,report_sha256,candidate_sha}`、`VERDICT_READ{report,report_sha256}`、`HUMAN_CHOICE`、`SEAT_CHANGE`、`ADOPT_LEGACY`；不存 `status` 字符串。

每次读状态重算：① 按 dispatch 的 `BATCH/SEQ/MUTATE`＋`BATCH_PLAN.csv` 重跑 `scope.mjs`；② 重建 manifest；③ 校验最新报告 SHA-256 与 `VERDICT_READ` 一致；④ 取最后一个非空行 `^RELAY_(BUILD|VERDICT) (\{.*\})$` 并校验 JSON；⑤ 用事件＋产物投影。任一不符→`BLOCKED(STATE_TAMPERED|VERDICT_MISSING|CANDIDATE_DRIFT)`。

来源位：`batch/seq/mutate`←dispatch＋`BATCH_PLAN.csv`；`candidate_sha`←manifest（唯一计算者，`BUILD_DONE` 只记录它）；`seqs[]`←`RELAY_BUILD` 尾行（唯一载体）；`build` 位←`BUILD_DONE` 事件存在；`review1/2/mode/verdict/fail/fails[]`←`RELAY_VERDICT`；`session/pid/exit/progress/human_choice`←事件。`fill.json` 和账目列不参与推进。

两份载体各管一件事，不重叠：`RELAY_BUILD`（施工报告尾行）**只**存逐 seq 证据 `{"status":"DONE","seqs":[{"seq":675,"loc":"src/server/similarity/x.js:42","test":"675-x.test.mjs"}],"gates":{"node_test":"1024/1023/0/1","size_over_20k":0}}`，不含 `candidate_sha`；`BUILD_DONE`（事件）**只**存「哪份报告、报告哈希、当时的候选哈希」`{report,report_sha256,candidate_sha}`，不含 `seqs[]`。`seqs[]` 只出现在尾行，`candidate_sha` 只由 manifest 算、由事件记录，任一事实都只有一处权威。工具校验每条 `loc` 的 `path:line` 存在、`test` 文件名在 `tests/` 且 seq 前缀相符，否则 `BUILD_EVIDENCE_INVALID` 不收。

新产物不构成第二事实源：事件只记事实，状态纯投影；尾行属于报告，报告变则 SHA 失配；manifest 内容寻址、仅工具生成；无手维护表。

### 3.2 候选 manifest 与 ADVANCE（H7）
候选集＝`MUTATE` 展开文件 ∪ 任务 seq 的 `tests/<seq>-*.test.mjs` ∪ 与基线不同的**内容层全集**，再减去 relay 自有子树。内容层按 `ledger/README.md`:101 六类：`src/`、`tests/`、`tools/`、`ledger/{rules.jsonl,BATCH_PLAN.json,BATCH_PLAN.csv,BATCH_SUMMARY.json}`、`artifacts/<batch>/fill.json`、表格原文列；另加 `artifacts/<batch>/**` 产物。基线 `base_ref` 取 `TASK_OPEN` 时的 git HEAD（`git rev-parse HEAD`），差异集取 `git diff --name-only <base_ref>` ＋ `git status --porcelain` 未跟踪项；open 前就已改动的脏文件同样入集。[选择] 以 git HEAD 而非 open 时工作树快照作基线，见 §9-S9。

**relay 自有子树排除规则（唯一一条）**：`artifacts/tools/relay/**` 与 `artifacts/<batch>/relay/**` 不进候选集。理由：这两处是本工具的队列、报告、manifest 与事件流；审核报告必然在评审过程中落盘，若入集则每轮 `candidate_sha` 必变，`CANDIDATE_DRIFT` 恒真、`ADVANCE` 永不可达（A5 现象）。排除后 `candidate_sha` 只反映被审对象，review1 与 review2 的哈希因此可比。审核报告与候选的绑定不走 `candidate_sha`，走 `VERDICT_READ{report,report_sha256}`（§3.1）——报告自身仍被哈希锁住，改报告即 `STATE_TAMPERED`。除这一条子树外无其他排除；`artifacts/<batch>/fill.json` 与其余批产物仍在集内。

manifest 为排序 `{path,size,sha256}`，删除项记 `{path,"deleted":true}`（不省略），`candidate_sha=sha256(manifest bytes)`。删除动作因此可核，不会只表现为「少一项」。review1、review2 尾行必须回填 dispatch 注入的 `candidate_sha`，与事件/当前 manifest 三方同值；异值即 `CANDIDATE_DRIFT`。

`ADVANCE` 同时满足：`review2.mode=="full"`、`review2.verdict=="PASS"`、`review2.candidate_sha==review1_pass.candidate_sha==当前 manifest`。否则 `advance=false`。施工完成、review1 PASS、review2 增量 PASS 只改 `next`。

### 3.3 E2 范围门（Q3）
义务边界只有一份载体：方案/施工里的 `RELAY_SCOPE{items:[{id,seq,files[]}]}`。工具用 `BATCH_PLAN.csv` 核 `seq`、`judgeMutate` 核 `files[]`，越批→`SCOPE_CROSS_BATCH`；方案中反引号 `src/…`/`tests/…` 未列入 `files[]`→`SCOPE_UNLISTED`。`items` 数量与集合由工具现算，不在任何尾行重复存储。

两审只引用、不复制：尾行写 `scope_sha256=sha256(RELAY_SCOPE 规范 JSON)`，不写 `items:N`；二审尾行同哈希即「审的是同一份边界」，异值→`SCOPE_ATTEST_MISMATCH`，差异项由工具按 items 集合直接列出。语义完整性不能机检（「一句话是否构成本批义务」），留痕形状：两审在报告 `## 范围核对` 节逐条写「该句 → item id 或 不属本批」，二审逐行核；这是人核，不是机检。

### 3.4 同一事实单点表示
`candidate_sha` 只由 `manifest.mjs` 计算，`BUILD_DONE` 只记录不重算，施工尾行不再写它；`seqs[]` 只在 `RELAY_BUILD` 尾行，`BUILD_DONE` 不复制；`build` 位只由 `BUILD_DONE` 事件存在与否决定；`evidence[]` 元素就是 `RELAY_BUILD.seqs[]` 原样透传（`{seq,loc,test}`），`fill.json` 回填时三列直抄，主控不做映射。

## §4 判活、超时与僵死（Q4、H6）
工具固定策略采样；主控不读 mtime、不看 `TaskOutput`、不以文件缺失判死。常量在工具内（非参数/环境变量）：`SAMPLE_S=30`、`STALL_S=180`、`ROUND_MAX_S=7200`（§9-S2）。僵死只有一个阈值：**连续 `STALL_S` 秒（6 个采样窗口）无任何进度信号**，不再叠加「3 窗口」第二判据；判定时刻＝`last_progress_at + STALL_S`，可从 `LIVENESS` 记录直接复算。

[选择] 四态命名与 `alive-idle` 第三态见 §9-S13。

| 机读状态 | 判据 | 处置 | 留痕 |
|---|---|---|---|
| `alive-progress` | pid 在；本窗口任一进度信号>0 | 继续，`current` 不变 | `LIVENESS{pid,sample_at,cpu_ms,bytes,last_progress_at}` |
| `alive-idle` | pid 在；本窗口无进度信号，但 `now-last_progress_at<STALL_S` | 继续；覆盖「静默但正常」（等子进程/等网络，CPU=0 也算） | 同上，`reason=NO_SIGNAL` |
| `alive-stalled` | pid 在；`now-last_progress_at≥STALL_S` | `BLOCKED(STALLED)`；只给 `WAIT_ONE_INTERVAL`/`CANCEL_SAME_ROUND`；不自动杀 | `LIVENESS`＋`reason=STALL_S` |
| `dead-partial` | pid 消失；报告缺失/尾行无效/退出非 0 | `BLOCKED(DEAD_PARTIAL)`；只给同会话重跑（新 `attempt`）/取消 | `EXIT{code,at}`＋报告哈希 |
| `dead-finished` | pid 消失；报告合法、退出码已记录 | 进入 `VERDICT_READ`/`BUILD_DONE` 校验 | `EXIT`＋`VERDICT_READ{report,sha256}` |

进度信号＝输出/err/报告字节增长 ∨ 进程树 CPU 增量>0 ∨ 子进程存活集变化。`alive-idle` 是第三态，专门覆盖 CPU=0 的合法等待，不再并入 `alive-progress`。超 `ROUND_MAX_S`→`BLOCKED(TIMEOUT)`，不自动杀，不等于 `dead-partial`。退出前写完报告按 `dead-finished`；缺尾行仍按 `dead-partial`，主控不得补写。

判活只由 `liveness` 产生；主控只看到 `alive/blocked`。启动记 pid/时刻/进程树根，退出记 code/最后进度；事件流是事实源，mtime 仅输入之一。

### 4.4 并发、重跑与工具重启
并发双启：`relay next` 先在 `store` 的 task 锁内检查「该 task 是否存在 `LAUNCH` 无 `EXIT` 的 pid」，存在→`ROUND_BUSY`，不 spawn；锁只覆盖「读投影→写 `LAUNCH`」这一段，spawn 在锁外。同一 task 同时最多一个 pid。

重跑身份：每次 `dead-partial` 后的重跑都写 `LAUNCH{attempt:n+1}`，报告名为 `<role>-r<N>-<mode>-a<attempt>.md`；同名覆盖不再可能，`VERDICT_READ` 以 `(report,attempt)` 为键。[选择] 见 §9-S10。

工具重启：启动时扫 `events.jsonl` 中无 `EXIT` 的 `LAUNCH`，用记录的 pid 与 `started_at` 重连；pid 仍在→按 `LIVENESS` 继续采样（不需要父进程句柄）；pid 不在→补写 `EXIT{code:"UNKNOWN"}` 并按 `dead-partial` 处理。四态因此对工具重启后的在跑子进程仍有归属。

`ADOPT_LEGACY` 唯一性：`relay open` 与 `ADOPT_LEGACY` 都检查该 `session_id` 是否已有 `ADOPT_LEGACY`/`SESSION_BOUND` 事件，有→`ADOPT_DUPLICATE`；同一 `session_id` 不得被第二个 task adopt。

## §5 会话与任务绑定（Q5、H5）
绑定键 `session_key=sha256(batch|task|role|seat)`，`role∈{review1,review2}`，`seat` 由工具按 Codeg 实时顺序选。只写 `SESSION_BOUND{session_key,task,role,seat,session_id,dispatch_sha256,bound_at}`，不建会话表。`relay next` 从事件取 id，只由工具拼 `--resume`；CLI 不接受 `--resume/--session/--seat`。

拒绝：同一 `session_id` 已绑另一 key→`SESSION_MISMATCH`；同 key 的 id 变化但无 `SEAT_CHANGE{reason}`→`SESSION_MISMATCH`；首次无绑定却带 resume→`SESSION_MISSING`；跨任务沿用旧会话→`SESSION_MISMATCH`。`SEAT_CHANGE` 仅 `cooldown|429|满10轮` 由工具写，旧会话 `RELEASED`，新会话另绑。review1/review2 独立；review2 只在一审 PASS 后启动，模型固定 `gpt-6.1-sol/ultra`，不由主控选。

候选绑定：施工交付时工具算 manifest 并写 `BUILD_DONE{candidate_sha}`，施工尾行不写 `candidate_sha`（§3.4 单点表示）；review1 dispatch 固定 `RELAY_EXPECT{round,mode,candidate_sha,baseline_sha}`，尾行回填同值；review2 dispatch 再带 `review1_pass_sha`，尾行须 `review1_pass_sha==candidate_sha==当前 manifest`。review 期间 manifest 变→`CANDIDATE_DRIFT`，本轮 verdict 不收；旧 review1 PASS 不用于推进，按 §2 回 `R1_INC`。

`ADOPT_LEGACY` 仅一次：既有 `.session` id 绑当前 task，记旧 dispatch/report 哈希；不改旧内容，不把旧报告当哈希证据。

## §6 主控剩余职责与席位调用（Q6、Q7、H3）
### 6.1 主控只读一行
`relay status --task <id>` 单行 JSON：
`RELAY {"v":1,"task":"…","state":"…","current":"build|review1|review2|main","next":"launch:build|launch:review1|launch:review2|human:choice|main:account|none","blocked":null|{"code":"…","detail":"…"},"human_choice":null|{"id":"…","options":["…"]},"candidate_sha":"…","advance":false,"evidence":[{"seq":675,"loc":"src/x.js:42","test":"675-x.test.mjs"}]}`

[选择] 字段集与顺序见 §9-S14；`v` 是格式版本，字段增删须升 `v` 并同步 `tail`。

`evidence[]` 的元素就是 `RELAY_BUILD.seqs[]` 原样透传（§3.1:52），字段 `seq/loc/test` 三者与 `fill.json` 的 seq／实现位置／证据列一一对应，主控按字段直抄，不做映射、不读报告。

| 主控动作 | 读什么 | 选择 | 输出 |
|---|---|---|---|
| 推进 | 上述一行 | 无；照 `next` 执行 `relay next` | 工具拼派单/选席/接会话/启动 |
| 人工阻塞 | `human_choice` | 只从 `options` 选 id，执行 `relay choose <id>` | 不写理由、不改状态 |
| 收口 | `advance=true` | 无；`evidence[]` 三字段直抄进 `fill.json` | 记账，不重新判 PASS |
| 升级 | `blocked` | 无；只转报 `code/detail` | 不归因、不取消在跑进程 |

四行均无「通读报告下判断」：`next/advance/blocked/human_choice/evidence` 全由工具算出；主控没有 `relay verdict`/`advance` 命令，也不能传 session/launcher/报告。只在 `relay open` 一次写 `task_id/batch/seq/mutate/task_kind`（`task_kind∈{code,plan,ledger}`，来自本批任务单，用于 §7 的归类；见 §9-S11），此后只写 `choice_id`。

### 6.2 工具如何拼派单与调席位（Q7）
`relay next` 生成完整派单：五项头用 `check-dispatch --emit`；范围块用 `--scope-emit --batch… --mutate…`（seq 从用例反推）；追加 `RELAY_TASK`、`RELAY_EXPECT{mode,round,candidate_sha,baseline_sha,report_path}`、固定「允许写 `<唯一交付物>`；其余只读，不跑构建/测试/提交」、落盘纪律「先骨架→每节写盘→连续未落盘≤5 项」、尾部 `RELAY_VERDICT`/`scope` 模板。

工具按实时顺序选席并写 `seat` 事件，不交主控选；会话由 §5 自动 `--resume`，review1/2 分开。派单先过 `check-dispatch --strict`、再过 `launch-gate` 才 spawn。

### 6.3 H2／H8 的四个拒绝点（不是「归档」就算完）
1. **派单只能由工具产出**：`relay next` 写 `artifacts/tools/relay/queue/<task>/<role>-r<N>-a<attempt>.md` 并记 `DISPATCH_EMITTED{path,sha256}`。`launch` 只接受队列内且 sha 与事件一致的派单，否则 `DISPATCH_UNREGISTERED`，不 spawn。手写派单（E7 的 `Write` 旁路）没有 `DISPATCH_EMITTED`，因此过不了这一关——不依赖 `PreToolUse` 是否安装。
2. **只有 `relay-exec` 能 spawn**：`relay-exec` 是唯一调用 `codex.exe` 的适配器（§10 `launch` 模块）；28 个旧启动器归档到 `tools/relay/retired/`，原位置替换为一行转发或删除。替换动作是施工单的一步，验收断言＝`rg -l 'codex\.exe|spawn\(' D:\tmp\codex-*.cjs` 结果为空。
3. **链外启动产不出可入链的结果**：即便有人绕过启动器直连 `codex.exe`，该进程没有 `LAUNCH` 事件；其写出的报告没有 `VERDICT_READ`，`ingest` 一律 `VERDICT_UNTRACKED` 拒收。`relay status` 另比对运行中的 codex 进程 cmdline 与 `LAUNCH` 集合，出现无主进程→`BLOCKED(UNTRACKED_PROCESS)`，主控只看到阻塞，不会误以为在跑。
4. **无开关**：`relay` 的 argv 只有 `open|status|next|ingest|choose|liveness` 六个子命令，各自参数白名单；出现 `--force`/`--skip`/`SKIP_*`/`RELAY_*` 环境变量即 `ARG_REJECT` 且记 `ARG_REJECT` 事件。`launch-gate` 保持无条件执行（`tools/lib/launch-gate.cjs` 现无 mtime/标记分支）。

主控可写仅 `open` 的 `task/batch/seq/mutate/task_kind` 与 `choose` 的 `choice_id`；头、范围、resume、模型、launcher、路径、模板都不写。落盘纪律由工具注入并检查：缺骨架/尾行/未落盘即不收；逐节写盘靠 mtime/事件观测，属半机检。

## §7 24 类主控错误判定表
口径：机检＝同一命令只读字节即可复现（含 `events.jsonl` 与报告字节）；半机检＝结构化声明/哈希可核，完整性或语义真伪仍须审核席签字；不可机检＝依赖判断或意图。留痕记录只有两种落点：`events.jsonl` 事件（字段在此定义，不再出现裸名字）或报告 `## 留痕` 节。缩写：`CD`=`check-dispatch --strict`，`M`=manifest，`V`=尾行，`L`=`liveness`，`A`=argv 白名单。

`events.jsonl` 新增字段定义（一次性，下文只用这些名字）：`READSET{path,sha256}` 主控本轮读过的文件及哈希；`WRITE_AUDIT{actor,path,sha256}` 写者与文件；`CITE{path,line,expect_contains,ok}` 引用断言及其结果；`five{functional,modular,no_patch,no_phantom,modifiable}` 五项逐项证据指针；`duty{module,remove_effect}` 单一职责共灭结论；`UI_BASELINE{style_line,selector}`；`SIZE_GATE{over_20k,files[]}`；`LAUNCH_PARENT{pid,ppid,cmdline}`；`REVIEW_WRITE_SET{path,sha256}`；`METHOD_WORDS{hits[]}`；`DISCIPLINE{sections_written,gap_max}`；`FAIL_COUNT{round,fail}`；`CANCEL{round,reason}`。写入者：`relay` 工具在对应子命令内写；审核席只写报告 `## 留痕` 节，由 `ingest` 抄进事件并校验哈希。

| # | 错误 | 机械覆盖 | 判定 | 依据 | 落点 |
|---|---|---|---|---|---|
| 01 | 改表前不回读，靠记忆 | `CITE` | 半机检 | 路径+行+子串可核；「是否读过」不可核 | §7 定义 `READSET`/`CITE`；`CITE_UNRESOLVED` 拒收 |
| 02 | 主控直接写产品代码 | `M` | 半机检 | 文件变了可核，作者身份靠 `WRITE_AUDIT` | §3.2＋`WRITE_AUDIT{actor}`；actor≠relay 且 path∈候选集→`MAIN_WROTE_CODE` |
| 03 | 替用户推裁定 | `CITE` | 半机检 | 06/09 原件行可核，意图不可核 | `CITE{path,line}` 必指 06/09；指不到→`CITE_UNRESOLVED` |
| 04 | 内容层变更后不走完整两审 | `M` | 机检 | 内容层六类全集入 manifest，且只排除 relay 自有子树（§3.2）；被审对象与报告分属两个哈希域 | `CANDIDATE_DRIFT` 只在被审对象变化时触发；报告改动由 `VERDICT_READ{report_sha256}` 拦为 `STATE_TAMPERED` |
| 05 | 单项达标冒充五项 | `V.five` | 半机检 | 五项各带证据指针，内容真伪须审核 | 尾行 `five{}` 五项缺一→`VERDICT_REJECT` |
| 06 | 非一审席做审核 | 绑定 | 机检 | `session_key` 含 role/seat | §5 `SESSION_MISMATCH` |
| 07 | 文件缺失/TaskOutput 判死 | `L` | 半机检 | 存活须实时采样，不是只读字节 | §4 四态＋`LIVENESS`；主控侧无判死命令 |
| 08 | 轻易取消在跑委派 | `CANCEL` | 半机检 | 取消动作可核，是否「轻易」不可核 | §4 只允许 `CANCEL_SAME_ROUND`；非 `STALLED/DEAD_PARTIAL/TIMEOUT` 下出现→`CANCEL_ILLEGAL` |
| 09 | 跨任务复用/压缩丢上下文 | 绑定 | 半机检 | 会话复用可核，丢上下文不可核 | §5 `SESSION_MISMATCH`；`CITE` 兜引用 |
| 10 | 自造 UI 视觉体系 | `CITE` | 半机检 | 冻结原件样式行可核，设计判断不可核 | `UI_BASELINE{style_line}` 须指冻结原件 63/64/66 行之一 |
| 11 | 方案/施工/增量 PASS 当收口 | 状态机 | 机检 | 仅 `ADVANCE` 置 `advance` | §3.2；`advance=true` 唯一来源 |
| 12 | 记账滞后、fill 与报告不一 | `V` | 半机检 | seq/loc/test 可对账，口径语义须人核 | `evidence[]` 与 `fill.json` 三字段比对，不等→`FILL_MISMATCH` |
| 13 | 超 20KB 压缩/`--no-verify`/调阈值 | `PRE` | 半机检 | 体积可核，提交参数不可核 | `SIZE_GATE{over_20k}` 由 gate 输出抄入；>0 不置 `advance` |
| 14 | 主控自判单一职责 | `V.duty` | 不可机检 | 共灭是语义判断 | 尾行 `duty[{module,remove_effect}]` 由审核席写；主控只转发 |
| 15 | 用 delegate 路径派单 | `A` | 半机检 | 父进程关系须启动时实时读进程树，事后只能读到工具自报的 `ppid`，不属「只读字节可复现」 | `LAUNCH_PARENT{pid,ppid,cmdline}` 在 spawn 时写；父进程不符→`LAUNCH_PARENT_INVALID`；无主进程→`UNTRACKED_PROCESS` |
| 16 | 审核席做变异探针 | `REVIEW_WRITE_SET` | 半机检 | 审核期间写集合可核，归因受并发干扰 | review 期间候选集出现变更→`CANDIDATE_DRIFT` 并记写者 |
| 17 | 主控指定改法、预下判据 | `CD` | 半机检 | 13 词可核，同义改写不可核 | `METHOD_WORDS{hits}` 非空→`ARG_REJECT` |
| 18 | 派单无落盘纪律 | 事件 | 半机检 | 骨架/尾行/mtime 可核，思维过程不可核 | `DISCIPLINE{sections_written,gap_max}`；`gap_max>5`→不收 |
| 19 | FAIL 数不降仍继续跑 | `FAIL_COUNT` | 机检 | 连续 3 轮 fail 不降可算 | §2 闸门；`BLOCKED(FAIL_NO_DECREASE)` |
| 20 | 归因未核实 | `CITE` | 半机检 | 批次/行号可核，解释不可核 | `CITE` 指 `BATCH_PLAN.csv` 行或原件行；指不到→拒收 |
| 21 | 汇报替审核定合规/替用户裁定 | 无 | 不可机检 | 自然语言判断不可机检 | 主控只允许贴 `relay status` 原文；自由结论不进链状态 |
| 22 | 复活方案/契约阶段 | `task_kind` | 半机检 | 阶段不由 relay 承载，故「无边」不等于能拦 | `open` 的 `task_kind` 只有 `code/plan/ledger`；不设 `plan_stage`/`contract_stage` 边，出现即 `ARG_REJECT` |
| 23 | 规则口径自造 | `CITE` | 半机检 | 原文行可核，切分语义不可核 | `CITE` 须指 02 原件行；指不到→`CITE_UNRESOLVED` |
| 24 | 压缩后凭摘要复述规矩 | `CITE` | 半机检 | 引用可核，记忆来源不可核 | 任何规矩陈述须带 `CITE`；缺→`VERDICT_REJECT` |

不可机检仅 14、21 两行。14 的替代留痕：审核席在报告 `## 留痕` 写 `duty[]`，二审逐模块复核；21 的替代留痕：主控输出只允许 `RELAY` 行原文与 `choice_id`，任何自由结论须带 `CITE` 且不入状态。二者「是否符合」由审核席判，主控不判。

## §8 迁移与兼容（Q8）
旧产物不重写、不删除、不追判：

- 1803 份派单、1586 份 err：原文/哈希保留为证据，不再作新链输入。旧入口的处置有拒绝点（§6.3 第 1—3 条）：归档后原位置无可用 spawn；即便残留，其派单不在 `queue/` 且无 `DISPATCH_EMITTED`，`launch` 直接 `DISPATCH_UNREGISTERED`。
- 168 份 B05 报告：原样保留、可引用；工具不解析其散文，不因缺 `RELAY_VERDICT` 改写/删除。只有新链轮次必须带尾行。
- 在跑会话：一次性 `ADOPT_LEGACY` 从既有 `.session`/派单哈希绑当前 task，记 `session_id`、旧报告/候选哈希（若有），之后由 §5 拒绝规则接管；旧内容不改。重复 adopt 同一 id→`ADOPT_DUPLICATE`（§4.4）。
- 旧报告**一律不能**充当 `review1_pass_sha`，无论是否带候选哈希：`ADOPT_LEGACY` 只绑会话、不导入 verdict；带哈希的旧报告也须对当前 manifest 重跑一轮 `R1_INC`，PASS 后才 review2。理由：旧哈希算的是旧候选集（无 `tools/`/`ledger/`，§3.2），与当前 manifest 不同域，直接比会假 PASS。
- `fill.json`/`BATCH_PLAN.csv`/旧日志是账目/证据，不是 relay 状态；不批量回填、不建迁移表。按 task 懒迁移，未 adopt 不进入状态机。
- 旧报告命名不改；新报告为 `artifacts/<batch>/relay/<task>/<role>-r<N>-<mode>-a<attempt>.md`（与 §4.4、§9-S10 同一形状，`attempt` 从 1 起），两者并存，靠 tail 行与哈希区分。同名覆盖因此不可能：同一轮第 n 次重跑必写新文件名，`VERDICT_READ` 的 `(report,attempt)` 键不会退化。

## §9 冲突、[选择] 与替代方案
| 编号 | [选择] | 理由 | 替代方案 |
|---|---|---|---|
| S1 | `R2_FIX_ONE` 保留 `ledger/README.md`:125 的「直跑」＝不插二审增量、直接回 `R2_FULL`；字节未变时照原文直跑，字节已变时前置一次 `R1_INC`（`next_review2_mode=full`），PASS 后仍回二审全量 | 一审报告判旧 S1 越权：`AGENTS.md` §2 权威顺序不含 §5 链型，§5 是 2026-11-16 用户裁定，方案不得以「权威顺序」为由改写。H7 要求二审只对「一审 PASS 的同哈希候选」执行，整改产新字节时必须有同哈希一审 PASS；该 `R1_INC` 只为绑定哈希，不改变「下一棒是二审全量」。这是**对例外的收窄**，需用户确认（U1） | ①旧 S1「字节变先 `R1_INC` 再 `R2_FULL`」未说明 `R2_INC` 从何而来，致其不可达；②完全照 §5 不插一审，二审将审未经一审 PASS 的字节，违反 H7 |
| S2 | 判活 `30s/180s/7200s` 写工具内 | 30s 够快；180s 无 CPU/输出才判僵死；2h 仅上限 | 主控传超时/读 mtime，形成旁路 |
| S3 | 事件流固定 `artifacts/tools/relay/events.jsonl`，状态纯投影 | 只存不可推导事实；报告/哈希一变投影失效 | 用 `fill.json`/手工 status 表，互相覆盖 |
| S4 | 判定写报告最后非空行 `RELAY_VERDICT {json}`，不建 sidecar | 同一报告自证，哈希即绑定 | 独立 verdict.json，易漂移 |
| S5 | 旧会话一次 `ADOPT_LEGACY`；缺候选哈希则重做 `R1_INC` | 不重写旧报告，也不让旧 PASS 绕过 H7 | 信任旧 PASS 直接二审 |
| S6 | 只留 `relay-exec`，旧 28 个入口归档/转发 | E9 证 26 个直连无闸；H2/H8 要求无旁路 | 保留旧启动器，仍是可用旁路 |
| S7 | 主控只看单行 `RELAY`，`next` 不收 session/launcher/报告参数 | H3 收窄输出面 | 主控填 `--resume`/模型/路径 |
| S8 | 12 个状态名，`R2_FIX_ONE`/`R2_FIX_MULTI` 按 `fail==1`／`fail≥2` 切分 | 原件只定行为不定命名；切分点取自 `ledger/README.md`:123/:125` 两个分支 | 单状态 `R2_FIX`＋内联 fail 判断 |
| S9 | 候选基线取 `TASK_OPEN` 时 git HEAD，不用工作树快照 | 快照会吞掉 open 前已改的脏文件（A5 的假 PASS）；HEAD 差分＋`status --porcelain` 可覆盖两者 | 工作树快照：open 前改动永不入 manifest |
| S10 | 重跑报告加 `-a<attempt>`，`VERDICT_READ` 以 `(report,attempt)` 为键 | 同名覆盖会让旧轮 verdict 被新字节顶替，只剩 `STATE_TAMPERED` | 覆盖同名报告：无法区分尝试 |
| S11 | `open` 增 `task_kind∈{code,plan,ledger}` | §7 第 22 行需区分 relay 承载的阶段；由任务单给出，不新增表 | 不设 `task_kind`：只有文档声明，拦不住 |
| S12 | FAIL 不降闸门＝最近 3 条 `FAIL_COUNT` 的两次比较均不降 | E5 实测 5/3/2/3/3 连跑 30 余轮；末三条 `2,3,3` 即触发，与事实一致，且比「3 轮各≥上一轮」少一个歧义读法 | 2 条记录（1 次比较）：单轮持平就停；5 条记录：已复现 E5 的浪费 |
| S13 | 判活四态命名为 `alive-progress`／`alive-idle`／`alive-stalled`／`dead-partial`／`dead-finished`，且把「静默但正常」独立成 `alive-idle` 第三态 | `ledger/README.md`:114 只要求「认报告实际字节、不以退出码判完成」，未规定存活态命名与粒度；四态是原件没有的取值。独立 `alive-idle` 是为了不让 CPU=0 的合法等待被判僵死 | 三态（`alive`／`stalled`／`dead`）：无法区分「静默但正常」与「CPU 冻结」，E1 会复发 |
| S14 | 单行状态 JSON 的字段集固定为 `v/task/state/current/next/blocked/human_choice/candidate_sha/advance/evidence` | `AGENTS.md` §5 只要求主控输出面收窄，未规定字段名与集合；本派单 H3 也只列语义（当前棒/下一棒/阻塞原因/一个选择），字段是方案取值 | 直接透传事件流：主控需自行聚合，输出面不收窄 |

**待用户确认（U1，S1 的一部分）**：`ledger/README.md`:125 的 FAIL=1 例外写「整改后直接再跑二审全量」。本方案对字节已变的整改前置一次 `R1_INC`，因为 H7 要求二审只审「一审 PASS 的同哈希候选」；字节未变时不前置，完全照原文。若用户裁定「该例外允许二审直接审未经一审 PASS 的新字节」，则删去已变分支的 `R1_INC`，`R2_FIX_ONE` 一律直达 `R2_FULL`；两种取值都在本方案内有落点，不由主控临场决定。

## §10 结构约束自证（Q9）
模块 ≤20000 B（目标 ≤8 KB；超限按功能边界拆，不压缩）。`cli`：argv 白名单/路由；`store`：append-only 事件与锁，代码内 `@state-holder relay-event-log`，仅依赖 `node:fs/path`；`tail`：**唯一尾行解析器**（`RELAY_BUILD`/`RELAY_VERDICT`/`RELAY_SCOPE` 共用，纯）；`transition`：§2 合法边与拒绝（纯）；`manifest`：候选哈希（纯＋只读 fs）；`liveness`：四态判定（纯）；`dispatch`：五项头/范围块/期望字段，复用 `check-dispatch`/`scope.mjs`；`launch`：spawn，复用 `launch-gate.cjs`；`scope-audit`：`RELAY_SCOPE` 核验，复用 `scope.mjs`。

依赖单向 `cli → dispatch/launch/transition/tail/manifest/liveness/scope-audit → store`，反向 import=0。组合根 `createRelay(deps)`；无 `extends`；不复制 `scope`/`launch-gate` 判据；尾行只由 `tail` 解析一次，`transition`/`scope-audit` 只消费其对象。`liveness` 注入点仅三处：`now()`、`readProc(pid)→{exists,cpu_ms,children[]}`、`readBytes(path)`；`liveness` 不持状态，采样历史写 `LIVENESS` 事件。除 `store` 追加器/锁外无模块级可变状态；`tail/transition/manifest/liveness` 为输入→输出纯函数。每个导出有 CLI 调用方或同目录测试；`export-contract` 快照仅索引；零读者=0。实施后必跑测试/校验/export-contract/20 KB 检查；本方案不写代码、不声称已跑。

单一职责按共灭判：`tail` 移走则三种尾行全部不可解析（`transition`/`scope-audit` 同时失效）；`manifest` 移走则 `candidate_sha` 无处计算，H7 与 `ADVANCE` 一起失效；`liveness` 移走则四态全无，`ROUND_BUSY`/取消枚举一起失效；`store` 移走则事件与锁全无，投影失效。各模块不承担第二个问题的输出。

## §11 整改对照表
| 编号 | 缺陷一句 | 落点 | 为什么现在拦得住 |
|---|---|---|---|
| H2 | 手写派单与直连 spawn 仍是可用路径 | §6.3:124-127（四点，`DISPATCH_EMITTED` 在 :124）；§3.1:44（事件流）；§8:168 | 队列外派单→`DISPATCH_UNREGISTERED`；无 `LAUNCH` 事件的进程→`UNTRACKED_PROCESS`；旧启动器验收断言 `rg 'spawn\('` 为空 |
| H6 | 僵死判据两个阈值（180s vs 90s），时刻不可复算 | §4:70（单阈值）；§4:72-78（四态） | 判定时刻＝`last_progress_at+STALL_S`，由 `LIVENESS` 事件直接复算；不再有「3 窗口」第二判据 |
| H8 | 只封 `choose` 的开关，argv 白名单无具体形态 | §6.3:127；§2:36 | 六个子命令各自参数白名单；`--force`/`--skip`/`SKIP_*`/`RELAY_*`→`ARG_REJECT` 并记事件；`launch-gate` 无条件执行 |
| Q1 | 转移表无入边进 `R2_INC`；FAIL=1 例外被改写 | §2:20-40（表＋`next_review2_mode`）；§9-S1:178；U1:191 | 逐边可达性由 `transition` 纯函数枚举，`next_review2_mode` 是唯一分流字段；`:125` 保留为「不插二审增量」，字节未变时逐字照原文 |
| Q4 | 同 H6；CPU=0 的合法等待被误判僵死 | §4:75（`alive-idle`）；§4:80（进度信号定义） | 第三态 `alive-idle` 覆盖等子进程/等网络；只有 `now-last_progress_at≥STALL_S` 才 stalled |
| Q6 | `evidence[]` 无字段定义，主控仍须读报告取 loc | §6.1:105（JSON 字段）；§6.1:107（透传规则）；§3.1:50（`RELAY_BUILD.seqs[]`）；§3.4:66 | `evidence[]` 元素＝`{seq,loc,test}`，与 `fill.json` 三列一一对应，主控直抄不映射 |
| A3 | 状态机与 §5 六步不逐条对应 | §2:40（逐条映射）；§2:34（`R2_INC` 入边）；§9-S1:178 | `ledger/README.md`:120-125 六步每步都能指出表内一行；`R2_INC` 由 `R2_FIX_MULTI→R1_INC→R1_PASS(inc)` 进入 |
| A4 | 07/08 误升机检、计数矛盾、17 处裸名字、19/22 无落点 | §7:139-171（重排表＋字段定义:142）；§2:40（19 的闸门）；§7:160（15 降半机检） | 不可机检只余 14/21 两行；裸名字全部收进字段定义段；19 的计数口径唯一（3 值 2 比较）；22 有 `task_kind` 枚举 |
| A5 | 候选集漏 `tools/`／`ledger/`，基线时点未定，删除未定义 | §3.2:57（内容层全集）；§3.2:59（唯一排除规则）；§3.2:61（`deleted`）；§9-S9:193 | 内容层六类全入 manifest；基线取 git HEAD＋未跟踪项；仅排除 relay 自有子树；删除项显式 `{deleted:true}` |
| A6 | 并发双启、重跑覆盖、工具重启无态、adopt 无唯一性 | §4.4:91（`ROUND_BUSY`）；§4.4:93（`-a<attempt>`）；§4.4:95（重启重连）；§4.4:97（`ADOPT_DUPLICATE`）；§8:181（命名同形）；§9-S10:194 | 同一 task 同时最多一个 pid；三处报告命名统一带 attempt；重启按事件内 pid 重连；重复 adopt 即拒 |
| A7 | S1 越权改用户裁定；五处自定取值未标 `[选择]` | §9-S1:185；§9-S8—S14:192-199；§2:18；§3.2:57；§4:74；§6.1:110；§8:181；U1:201 | 五处取值全部登记为 `[选择]` 并给替代方案（四态命名=S13、JSON 字段集=S14）；S1 不改裁定，字节已变分支单列 U1 |
| A8 | 带哈希旧报告可被读成 `review1_pass_sha`；旧入口无拒绝点 | §8:168（拒绝点）；§8:171（一律不作绑定证据）；§8:173（命名） | 旧报告无论有无哈希都不导入 verdict；旧入口由 §6.3 的队列与父进程两道拒 |
| A9 | 义务边界三载体；`candidate_sha`／`seqs[]` 两处表示；`evidence[]` 与 fill 无对应 | §3.3:66（单一载体）；§3.3:68（只存哈希不存计数）；§3.1:52（两载体分工）；§3.4:71（单点表示）；§5:104（尾行不写 candidate_sha）；§6.1:115（字段对应） | `RELAY_SCOPE` 是唯一边界；`seqs[]` 只在 `RELAY_BUILD`，`candidate_sha` 只在 manifest/`BUILD_DONE`；`evidence[]` 直接透传 `seqs[]` |
| A10 | `R2_INC` 不可达形成死分支；两份尾行解析；`liveness` 注入点未定义 | §2:19-40（可达性）；§10:194（`tail` 唯一解析器）；§10:196（三注入点） | `transition` 枚举全部边，无不可达状态；`RELAY_*` 三种尾行只由 `tail` 解析；`liveness` 注入 `now/readProc/readBytes`，自身无状态 |
| 04 | 候选集漏 `tools/`／`ledger/`，哈希相等不蕴含内容层未变 | §3.2:55；§7:141（第 04 行） | 内容层六类入 manifest 后，`candidate_sha` 相等即蕴含内容层未变，`CANDIDATE_DRIFT` 才成立 |

## §12 本轮改动与已 PASS 项的影响
| 编号 | 现象一句 | 新落点 | 为什么现在成立 | 复跑方式 |
|---|---|---|---|---|
| Q1 | `next_review2_mode` 称由「上一轮 verdict」推出，`R1_PASS` 时上一轮是 review1 PASS（`fail=0`），`inc` 取不到值，`R2_INC` 仍是死边 | §2:34（取值来源改为「最近一条 `role=review2` 的 `RELAY_VERDICT`」）；§2:36（四条入边枚举） | 取值点唯一且可判定：review1 PASS 时不读自己的 `fail`，读该 task 最近一条 review2 事件；无 review2 事件→`full`。四条入边①—④逐条给出起点与终点，含 `R2_INC_PASS→R2_FULL→FAIL≥2` 的再入 | 读 §2:34 的三种取值条件，对 §2:36 四条入边逐条代入，检查每条都能从 `R2_INC`/`R2_FULL` 到达 |
| A4 | ①第 19 行「连续 3 轮 fail 不降」有两种读法（3 值 2 比较 / 4 值 3 比较），对 E5 的 5/3/2/3/3 结论相反；②第 15 行「父进程必为 relay-exec」须实时读进程树，误升机检 | §2:40（唯一口径：最近 3 条 `FAIL_COUNT`，`c2>=c1 且 c3>=c2`）；§7:160（第 15 行降为半机检） | ①只有三个值与两次比较，5/3/2/3/3 取末三条 `2,3,3` 必触发，无第二种读法；②第 15 行判据改为「spawn 时写 `LAUNCH_PARENT`，事后只读字节」，与 §7 口径一致 | 取 §2:40 的口径对 5/3/2/3/3 手算；核对 §7:160 判定列是否为「半机检」 |
| A5 | `artifacts/<batch>/**` 把审核报告自身纳入候选集，报告一落盘 `candidate_sha` 必变→`CANDIDATE_DRIFT` 恒真、`ADVANCE` 不可达 | §3.2:59（唯一排除规则：`artifacts/tools/relay/**` 与 `artifacts/<batch>/relay/**`）；§3.2:57（其余内容层六类与批产物仍在集内） | 被审对象与报告分属两个哈希域：`candidate_sha` 只覆盖被审对象，报告由 `VERDICT_READ{report_sha256}` 锁定。排除规则只有一条且写明理由，不含其他白名单 | 按 §3.2:57-59 列出的集合对任一报告路径求成员关系：报告路径应被排除，`fill.json` 应仍在集内 |
| A6 | 报告命名两处不一致：§4.4/§9-S10 带 `-a<attempt>`，§8 不带，`VERDICT_READ` 的 `(report,attempt)` 键会退化 | §8:181（改为 `<role>-r<N>-<mode>-a<attempt>.md`，注明与 §4.4、§9-S10 同形）；§4.4:93（原定义） | 三处现在同一字符串形状；同一轮第 n 次重跑必写新文件名，键不会退化，覆盖不可能发生 | 检索全文中 `<role>-r<N>-<mode>` 的所有出现，应全部带 `-a<attempt>` |
| A7 | 上轮点名五处自定取值，只登记三处；「判活四态命名」与「单行 JSON 字段集」未标 `[选择]`，而 §11 自称五处全登记 | §9-S13:198（四态命名＋`alive-idle` 第三态）；§9-S14:199（单行 JSON 字段集）；§4:76 与 §6.1:113 各加指针 | 两处取值现各有 `[选择]` 行、理由与替代方案；正文用指针回指，登记与正文可互相定位。S8—S12 与 S13—S14 合计覆盖上轮点名的五处 | 对 §4:76、§6.1:113 的指针各回查 §9，确认有对应行且含「替代方案」列内容 |
| A9 | `BUILD_DONE{candidate_sha,seqs[]}` 与 `RELAY_BUILD` 同时持有 `seqs[]`/`candidate_sha`，且正文两处断言互相否定 | §3.1:52（两载体分工：尾行只存 `seqs[]`+`gates`，事件只存 `report/report_sha256/candidate_sha`）；§3.4:71（单点表示复述）；§5:104（施工尾行不再写 `candidate_sha`） | 每个事实只有一处权威：`seqs[]` 仅在尾行，`candidate_sha` 仅由 manifest 算、由 `BUILD_DONE` 记录。删去「`RELAY_BUILD` 是构建事实的唯一载体」与「另设 `build` 位」这对互否表述 | 在 §3.1:52 与 §3.4:71 中检索 `seqs` 与 `candidate_sha` 的归属句，应各只指向一处载体 |
| 04 | 该行标「机检」的前提是「哈希相等即内容层未变」，而报告入集使哈希每轮必变，前提自破 | §7:149（依据改为「只排除 relay 自有子树，被审对象与报告分属两个哈希域」）；§3.2:59（排除规则） | 前提重建为两个独立哈希域：`candidate_sha` 只对被审对象，报告由 `report_sha256` 单独校验。`CANDIDATE_DRIFT` 只在被审对象变化时触发，不再每轮必报 | 读 §7:149 与 §3.2:59，确认「机检」依据不再引用「报告也在集内」这一被否前提 |

### 12.1 已 PASS 八条的影响核对
| 已 PASS 项 | 是否受影响 | 依据行号 |
|---|---|---|
| H2 | 不受影响 | §6.3:132-135 四点未改；§3.1:52 只调整载体分工，`DISPATCH_EMITTED`/`LAUNCH_PARENT` 判定不变 |
| H6 | 不受影响 | §4:74 单阈值与 §4:78-84 四态未改；A4 只动 §2:40 计数口径与 §7:160 归类，不触及 `STALL_S` |
| H8 | 不受影响 | §6.3:135 六子命令白名单与 §2:38 拒绝点未改 |
| Q4 | 不受影响 | §4:81 `alive-idle`、§4:86 进度信号定义未改；A7 只在 §4:76 增一行指针 |
| Q6 | 不受影响 | §6.1:110 的 `RELAY` JSON、§6.1:115 透传规则未改；A9 只改 `BUILD_DONE`/`RELAY_BUILD` 分工，`evidence[]` 仍取自 `RELAY_BUILD.seqs[]` |
| A3 | 不受影响 | §2:36 四条入边保留；Q1 只把 `next_review2_mode` 的取值来源写清，边集合未变 |
| A8 | 不受影响 | §8:177「旧报告一律不作 `review1_pass_sha`」、§8:174 拒绝点未改；A6 只改 §8:181 的文件名 |
| A10 | 不受影响 | §10:204 `tail` 唯一解析器、§10:206 三注入点、§10:208 共灭分析未改；A9 未新增解析器 |
