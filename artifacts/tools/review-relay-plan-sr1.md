对象路径 `artifacts/tools/relay-plan.md`
字节数 45054
sha256 E4E5FC442EEEFF11D0B4D3A83E0B9B1E25F2834E3F2346F4034A257550BD7FCC

# 交接中继方案二审全量第一轮

范围为方案可执行性与原件一致性。

## H1—H8

H1｜FAIL｜`artifacts/tools/relay-plan.md:61,63` 用升降结束时的「当前 manifest」比对，`:104` 声称评审期间变化即拒。没有评审读取的冻结字节或期间漂移证据。A→B→A 时，各次哈希可均为 A，两审读过 B 仍满足推进式。｜`D:/tmp/dispatch-relay-plan.md:61`「链的推进只由『二审全量 PASS 且候选字节与一审 PASS 时一致』触发」。

H2｜FAIL｜`artifacts/tools/relay-plan.md:132–134` 可校验入队派单，但明确保留链外直连；在同一合法 `LAUNCH` 存续时，链外写入已经分配的合法报告路径，方案没有把写入者与该 `LAUNCH` 绑定。`VERDICT_READ{report,report_sha256}`（`:46`）记录的是工具读取的字节。｜`D:/tmp/dispatch-relay-plan.md:62`「派单、产物回传、状态流转走同一入口」；`:55–57` 记录既有 Write 与启动器旁路。

H3｜PASS｜`artifacts/tools/relay-plan.md:110–122` 的单行 `RELAY` 有 `current/next/blocked/human_choice`；下一棒按 `next` 触发，人工分支用选项 ID，升级直接转报 `code/detail`。这是交接显示面；收口字段另见 Q6。｜`D:/tmp/dispatch-relay-plan.md:22,63`「读工具给出的一行状态、按状态发出下一棒」；状态包含「当前棒、下一棒、被阻塞原因、需要人做的一个选择」。

H4｜FAIL｜`artifacts/tools/relay-plan.md:46,50` 称事件「只存不可推导事实」，`:34,40` 又持久化可由尾行重算的 `next_review2_mode`、`FAIL_COUNT`，`:100,112` 要记录事件绑定却无 `.session` 权威迁移；`:48` 只验最新报告，可从被改的旧报告重投影出不同结果。｜`D:/tmp/dispatch-relay-plan.md:64`「状态必须能从既有产物……机读推出，或由工具自身写入并同时作为唯一来源」；`ledger/README.md:112` 规定二审会话登记。

H5｜FAIL｜`artifacts/tools/relay-plan.md:97,100–106` 的全局唯一性仅有『检查是否已有』，`:91` 的锁按 task，两个 task 可同时认领同一个 `session_id`。`:100` 只定义 `review1|review2`，施工与整改的固定会话和与一审隔离未进入绑定。｜`D:/tmp/dispatch-relay-plan.md:65`「跨任务复用、换任务沿用旧会话必须被拒」；`ledger/README.md:107–109,132` 同任务审核续跑且一审与作者不同会话。

H6｜FAIL｜`artifacts/tools/relay-plan.md:82–86,95` 同一非零退出且报告合法同时符合 `dead-partial` 和 `dead-finished`；重启后只能写 `UNKNOWN`，即使报告实际完整也判 partial。`:74` 只有固定无进度阈值，无法区分超过阈值的合法静默与僵死。｜`D:/tmp/dispatch-relay-plan.md:66,75`「存活／超时／僵死由工具判定并留痕」，四种情形均须有机读判据和处置；`ledger/README.md:114` 完成只认报告实际字节。

H7｜FAIL｜`artifacts/tools/relay-plan.md:28,61,104` 校验派单、报告和某一时刻的 manifest 值，未绑定评审实读字节；`:28` 对已变字节仅保守插一审，尚未裁定的例外无法在现有链同时满足两个条件。｜`D:/tmp/dispatch-relay-plan.md:67`「每棒产物与其输入候选哈希一同记录」；`ledger/README.md:125,134` 特例直跑与旧 PASS 作废并列。

H8｜FAIL｜`artifacts/tools/relay-plan.md:135` 对 relay 参数拒绝 `--force` 等，`:133–134` 明示直连进程仍能写报告。`:38`、`:134` 只核尾行、会话与事件，未定义在合法轮次已存在时拒绝外部代写；`:30` 也未规定 I4 失格全量之前如何处理失败结论。｜`D:/tmp/dispatch-relay-plan.md:68`「工具在任何状态下都不允许跳过链上的一棒」。

## Q1—Q9

Q1｜FAIL｜`artifacts/tools/relay-plan.md:18–36` 有状态和拒绝枚举，但 `:34` 按 `fail==1→full` 会把二审增量 FAIL=1 也送全量；`R2_INC_PASS` 字节变化的入边接到 `R1_INC` 后，最近二审 verdict 为 PASS/0，无分流值。｜`D:/tmp/dispatch-relay-plan.md:72` 要求合法转移及非法拒绝；`ledger/README.md:123–125` 只有二审全量单 FAIL 才进入例外。

Q2｜FAIL｜`artifacts/tools/relay-plan.md:46–52` 对轨迹给事件路径、尾行正则和来源位，但未定义如何从各轮已绑定报告重算失效边、如何校验旧报告和恢复处于 `R2_INC_PASS` 的任务；`:34,40` 与「只存不可推导事实」冲突。｜`D:/tmp/dispatch-relay-plan.md:73` 要求「每个状态位从哪个既有产物取」和避免第二事实源。

Q3｜FAIL｜`artifacts/tools/relay-plan.md:66–68` 校验 seq 批次、路径范围和两审同哈希，却未校验 `id` 与 `ledger/BATCH_PLAN.csv` 中同一行的 `seq,id` 对；同批内 scope 可用 seq 675 带 GM-325，逐句留痕只把句子连到 item，未规定核对这一对及同批跨 M 的误领。路径遗漏闸只扫描散文中的指定反引号写法，同一句去掉反引号即失去该闸。｜`D:/tmp/dispatch-relay-plan.md:50,74` 要阻断 E2 并为语义不能机检部分留可核痕迹；`ledger/BATCH_PLAN.csv:638,676` 分别为 `637,GM-325,…,B04` 与 `675,GM-015,…,B05`。

Q4｜FAIL｜`artifacts/tools/relay-plan.md:80–86` 给出五个标签，但合法静默满 180 秒自动转僵死，`cpu_ms` 持续增而报告一直不动则永远为 progress 直到 2 小时上限；`:83–84` 对非零退出的有效报告重叠。｜`D:/tmp/dispatch-relay-plan.md:75` 要分别处理「CPU 冻结、静默但正常、已死未收尾」；`PLAYBOOK.md:173` 日志涨而交付物长时间不动是空转信号。

Q5｜FAIL｜`artifacts/tools/relay-plan.md:100–106` 绑定有键与字段，但在 PID 冒用、跨 task 同时认领、初次启动时真实会话 id 如何取得并登记、施工重跑应续哪个会话均无闭合入口。｜`D:/tmp/dispatch-relay-plan.md:76` 要绑定键、存放位置和跨任务拒绝；`ledger/README.md:107–112` 要求锁定审核会话并用首次 `session id:` 续跑。

Q6｜FAIL｜`artifacts/tools/relay-plan.md:117–124` 有四项动作；收口动作只能读 `{seq,loc,test}` 后直抄。该行缺 `status/depends` 和义务缺口，主控不另看证据便无法按原件回填；`advance` 式也不区分方案、账目与产品批次关闭。｜`D:/tmp/dispatch-relay-plan.md:77` 要核主控逐项读、选、输出；`ledger/BATCH_PLAN.md:206–211` 收口须证据、gate、归属并区分状态；`AGENTS.md:80` 回填随施工证据。

Q7｜FAIL｜`artifacts/tools/relay-plan.md:127–129,137` 用统一模板注入 `RELAY_VERDICT/scope` 和『其余只读，不跑构建/测试/提交』，却无按 build/review 分派的模板，初轮施工的用例红→绿无法在该约束下完成，也未定义按上轮阻断项与候选差分生成续审正文或派前骨架。`:129` 写两次同一严格闸，现有 `launch-gate` 内部已调用 `check-dispatch --strict`。｜`D:/tmp/dispatch-relay-plan.md:78` 要说明派单拼装和主控可写字段；`AGENTS.md:84–87` 分角色要求；`ledger/README.md:111,125` 续审需变化及差异集；`PLAYBOOK.md:171` 派前先生成骨架；`tools/lib/launch-gate.cjs:14` 已 `spawnSync(... [GATE,'--strict',abs])`。

Q8｜FAIL｜`artifacts/tools/relay-plan.md:176–181` 保留旧正文，但『在跑会话』只导入会话元数据，没有 pid、日志、实际报告路径和轮次的接管机制；`:179` 要求直接重跑 `R1_INC`，`:22–25` 无 adopt 到该态的入边。方案先要求仍在跑的会话交合规新尾行，又不给旧结果入链。｜`D:/tmp/dispatch-relay-plan.md:79` 原产物及在跑会话不得要求重写或失效；`ledger/README.md:107–112,114` 同会话续跑，以实际报告字节判完成。

Q9｜FAIL｜`artifacts/tools/relay-plan.md:204–208` 提供九模块名称与 `store` 登记提议，余下五个模块无逐项共灭验证；声称每个导出有 CLI 调用方『或同目录测试』，未给公开签名及实际生产消费者。`liveness` 纯函数声称与采样过程未区分，`manifest`『纯』又读 fs。｜`D:/tmp/dispatch-relay-plan.md:80` 要单文件、单向依赖、登记、零读者自证；`AGENTS.md:7–11,13` 要依赖导出契约、逐模块核消费者并禁无读者公开面。

## 状态机、审核链与 I1—I4

S00｜FAIL｜`artifacts/tools/relay-plan.md:22` 列 `I_OPEN → B_SUBMITTED` 的触发为 `RELAY_BUILD status=DONE`，`:38,111,127` 没给初始 `launch:build` 从何发出，也没有列整改启动边与 build 的会话绑定。候选提交之前缺生产者入边。｜`D:/tmp/dispatch-relay-plan.md:18,62,72` 链包括编码交接，Q1 要状态与合法转移集合。

S01｜PASS｜`artifacts/tools/relay-plan.md:23–24` 明定 `B_SUBMITTED→R1_FULL`，曾有一审即 `ILLEGAL_EDGE`；一审收到 PASS 或 FAIL 对应不同状态。｜`ledger/README.md:120` 第一次一审为全量。

S02｜FAIL｜`artifacts/tools/relay-plan.md:24–26` 有一审 FAIL 后新哈希进入增量、增量 PASS 无回首轮全量。`:25` 只收实质哈希变更，报告结论/环境错误需要同候选复跑时没有清晰区分，`:27,38,48` 无 `PASS`/`FAIL` 与 `fail` 数、ID 唯一性、角色和 mode 全量校验契约，不能保证边的触发条件互斥。｜`ledger/README.md:121,143` 整改后再增量，派单/环境缺陷不计轮次；`D:/tmp/dispatch-relay-plan.md:72` 要求非法转移拒绝点。

S03｜PASS｜`artifacts/tools/relay-plan.md:26,34` 最近无二审时选 `full`，并在 `R1_PASS` 后才发 `R2_FULL`；初始模式分支有定义。｜`ledger/README.md:122`「二审的第一轮：全量」。

S04｜FAIL｜`artifacts/tools/relay-plan.md:27,29–34` 多阻断全量 FAIL 有到二审增量的完整名义路径；任何增量 FAIL 也归 `R2_FIX_MULTI`，但最近二审增量 FAIL/1 会被 `:34` 分到 `full`，应走的下一次增量二审缺边并出现反向边。｜`ledger/README.md:123,125` 二审 FAIL 循环到增量 PASS，单 FAIL 例外限二审全量。

S05｜FAIL｜`artifacts/tools/relay-plan.md:30–34` 同哈希增量 PASS 能补全量；已变字节回 `R1_INC`，但最近二审是 PASS/0，`next_review2_mode` 未定义。`:36` 只枚举同哈希，不能支撑所有入边可达。｜`ledger/README.md:124,134–135` 补全量、整改新字节旧一审 PASS 作废、全量 PASS 才收口。

S06｜FAIL｜`artifacts/tools/relay-plan.md:28,42,186,201` 对整改新字节前置一审增量；同哈希反而可提交一份新 build 报告直跑，未说明哪项整改可在候选未变时成立或如何把本轮差异集附给二审。｜`ledger/README.md:125`「整改后直接再跑二审全量」且「该轮整改差异集随派单附二审」；`AGENTS.md:79` 同候选一审 PASS 是二审入口。见 U1。

S07｜FAIL｜`artifacts/tools/relay-plan.md:26,48,104` 发起前、在审中分别写『变→回 `R1_INC`』与 `BLOCKED(CANDIDATE_DRIFT)`；`:24–31` 无正在 `R1_FULL/R1_INC/R2_FULL/R2_INC` 时漂移后的触发、attempt、旧 PASS 失效与恢复边，横切 `BLOCKED` 无通用退出合同。｜`ledger/README.md:100–103,134` 内容层须重审，旧一审 PASS 作废。

S08｜FAIL｜`artifacts/tools/relay-plan.md:95,97,179` 有重启与 adopt 叙述，`:22–32` 无导入候选直接进入 `R1_INC` 的起边，无从分辨是否已有首轮一审及对应差异基线。｜`ledger/README.md:118,120–121,133` 首轮无基线，增量须有上轮及差异。

S09｜FAIL｜`artifacts/tools/relay-plan.md:40` 只跟踪一审，任意夹在两次二审 FAIL 之间的一审 PASS 记 `0` 可清掉不收敛信号；旧历史 PASS/0 和单轮 FAIL/1 后若再 FAIL/1 也符合方案阈值，未表达同一根因或整改方向。`:38,40,120` 仅列两个选择，没有定义停止或重划范围后的状态、候选与权限边。｜`D:/tmp/dispatch-relay-plan.md:53,104` FAIL 轨迹不降仍跑须兜住；`PLAYBOOK.md:195–205` 二次失败即停、先判方向。

I1｜FAIL｜`artifacts/tools/relay-plan.md:57,61,104,127` 只定义文件路径/大小/哈希及 `baseline_sha` 引用，无申报文件和行段结构、准确差异集比较点、沿用清单或不符拒绝。｜`ledger/README.md:118,127,133` 要差异清单、逐条沿用且未申报文件或未申报行段即 FAIL。

I2｜FAIL｜`artifacts/tools/relay-plan.md:52,127` 只提供施工方自报的测试计数/文件名，审核派单统一「不跑构建/测试/提交」，无增量二审独立复跑原 FAIL 红→绿命令或判定落点。｜`ledger/README.md:128` 要审核方「自己跑命令，不复述施工方或主控的输出」；`:139` 限制审核派单措辞，两者的具体执行边界在方案未定义。

I3｜FAIL｜`artifacts/tools/relay-plan.md:68,127,156` 逐句核的是范围，模板缺全部直接消费者、逐消费者的断言及非代码对象的下游引用；结构行的 `export-contract` 也仅提供索引。｜`ledger/README.md:129,131` 改动文件的全部直接消费者各至少一条反证；非代码逐条核下游引用。

I4｜FAIL｜`artifacts/tools/relay-plan.md:30` 仅在 `R2_INC` 写「I4 增量资格不成立→强制 `R2_FULL`」，未定义四项触发与非代码触发、资格字段和拒绝增量尾行的时点。增量结论误收后再补全量，或资格判断时已经跳过一审，都未被契约排除。｜`ledger/README.md:130–131` 新文件、接口/导出、数据结构、判据变化及非代码对应条件均使本轮强制全量。

S10｜FAIL｜`artifacts/tools/relay-plan.md:27,32,63,121,124,167` 全量 PASS 通用终态随后直接回填，`task_kind=plan|ledger` 的全量 PASS 也满足相同式；`ADVANCE` 后无验账、关闭、重启重放或回填改候选后的边。｜`ledger/README.md:92–95,135` 仅阶段代码通过时回填；`AGENTS.md:16–20,80` 批次收口另需实际证据、gate、未交付项归属。

## §7 二十四类判定

E01｜FAIL｜`artifacts/tools/relay-plan.md:142,146` 的半机检分类合理；可重读 `CITE.path/line/expect_contains`，但未定义哪个入口主动记录 READSET、如何将该读取与后续写操作关联，声称 `CITE_UNRESOLVED` 可拦这一类缺少前件。｜`D:/tmp/dispatch-relay-plan.md:84,86` 要落点与判据，错误为「改表／白名单／夹具前不回读」。

E02｜FAIL｜`artifacts/tools/relay-plan.md:147` 的半机检分类合理，但将 `actor≠relay` 且候选路径认作主控写代码，正常执行席也满足这个式子，非产品候选同样误报。`:142` 没有采集能区分 `main` 与 `build` 的独立来源；diff 只证明发生字节变化。｜`D:/tmp/dispatch-relay-plan.md:87` 违规主体是主控；`PLAYBOOK.md:11–16` 主控与执行角色分工。

E03｜FAIL｜`artifacts/tools/relay-plan.md:148` 的半机检分类合理，但落点仅允许 06/09 路径，排斥当前用户明确指令，也没有表达同条错误的另一方向「把流程问题抛给用户」。存在合法路径的误拒和流程越权的漏检。｜`AGENTS.md:44–48` 当前明确指令优先；`D:/tmp/dispatch-relay-plan.md:88` 两种越权均在本行。

E04｜FAIL｜`artifacts/tools/relay-plan.md:149` 将整个重审约束判机检，字节只能复算枚举过的哈希。`:57–61` 有目录排除、范围外的表格无路径清单、评审期恢复原值，以及 §2 的漂移缺边，故可复算当前指纹仍不能复现完整拒绝。｜`D:/tmp/dispatch-relay-plan.md:89` 核内容变更后的整链；`ledger/README.md:99–103` 依是否改变可核事实判改动层。

E05｜PASS｜`artifacts/tools/relay-plan.md:142,150` 定义 `five` 的五个键与缺项拒绝，机读只检查证据指针是否齐全，内容真伪委托审核；半机检口径成立。｜`AGENTS.md:4–15` 五项同时成立；`D:/tmp/dispatch-relay-plan.md:90` 禁止用单项冒充五项。

E06｜FAIL｜`artifacts/tools/relay-plan.md:151` 称机检，`session_key` 的 `role/seat` 只能回放自报标签；`:100,129` 无可重验的当轮 Codeg 合格席位证据，且未防同一真实作者会话被当一审。`SESSION_MISMATCH` 只核已绑定身份。｜`D:/tmp/dispatch-relay-plan.md:91` 核非一审席做审核；`ledger/README.md:84–88,132` 实时席序与作者会话隔离。

E07｜PASS｜`artifacts/tools/relay-plan.md:74,78–84,152` 将判死的进程事实留为需采样的半机检；文件缺失要与 pid 消失合用，主控无判死命令。此条分类与狭义落点成立；退出状态歧义另见 H6。｜`D:/tmp/dispatch-relay-plan.md:92` 禁止用文件缺失或 `TaskOutput` 判死。

E08｜FAIL｜`artifacts/tools/relay-plan.md:82,153` 的行为语义属于半机检；规则声称只允许几个状态，仍在 `alive-stalled` 的存活 pid 上暴露 `CANCEL_SAME_ROUND`；`:122` 又说主控不取消在跑进程，无取消语义区别或可回放的守卫。｜`D:/tmp/dispatch-relay-plan.md:93` 不得轻易取消在跑委派；`PLAYBOOK.md:388`「进行中的进程一律不 kill，配置错了也等它跑完」。

E09｜FAIL｜`artifacts/tools/relay-plan.md:102,154` 用绑定和 `CITE` 做半机检合理，但实际绑定跨 task 的原子性缺失；无压缩后的必要上下文/前次报告核对时点，引用存在无法证明恢复时读取本轮约束。｜`D:/tmp/dispatch-relay-plan.md:94` 会话与压缩两方面；`ledger/README.md:107–112` 同会话及续派差异、上轮报告。

E10｜PASS｜`artifacts/tools/relay-plan.md:142,155` 有 `UI_BASELINE{style_line,selector}` 并限定三行；对是否继承同类构件留给审核席判断，分类为半机检。｜`AGENTS.md:33` 唯一视觉基线为冻结原件第 63、64、66 行；`D:/tmp/dispatch-relay-plan.md:95` 查自造视觉体系。

E11｜FAIL｜`artifacts/tools/relay-plan.md:156` 称只读可判收口，`:63,121,124` 对方案、账目、代码的全量 PASS 一律 `advance`；仅由字节算出 advance，不能区分工具任务结论和产品批次收口，后者的实际 gate 与归属也未纳入。｜`D:/tmp/dispatch-relay-plan.md:96` 禁止把方案/施工/增量 PASS 当收口；`AGENTS.md:18–20` 批次条件。

E12｜FAIL｜`artifacts/tools/relay-plan.md:157` 的半机检分类合理；定义了 `FILL_MISMATCH` 名称，但 `:111,121` 没有回填完成事件、时限或对账执行时点；既有 `fill` 无 `test` 字段且另有 `status,depends`，三字段不能覆盖差异。｜`D:/tmp/dispatch-relay-plan.md:97` 同时要求及时性及口径一致；`ledger/README.md:92–95` 二审通过立即记账且单一写者。

E13｜FAIL｜`artifacts/tools/relay-plan.md:158` 半机检可核体积，但用 gate 输出抄录的 `SIZE_GATE` 当阻断来源；`:63` 未检查该事件。未核 `.git/hooks/pre-commit` 的阈值字节与压缩绕限的证据形状，也没有证明没有绕过实际闸门。｜`AGENTS.md:11` ≤20000 B、禁压缩/生成绕过、`--no-verify`、调阈值；`D:/tmp/dispatch-relay-plan.md:98` 错误范围包含这三类。

E14｜PASS｜`artifacts/tools/relay-plan.md:159,171` 把共灭结论交审核席，具名字段 `module,remove_effect`，二审逐模块复核；语义判定不可机检，替代留痕有写者和复核点。｜`AGENTS.md:8` 主控、机检只报候选信号，审核席读全部消费端作判；`D:/tmp/dispatch-relay-plan.md:99,111` 不可机检须有留痕。

E15｜FAIL｜`artifacts/tools/relay-plan.md:160` 正确降为半机检，但 `LAUNCH_PARENT_INVALID` 没有给合法父进程身份或比对时点；`:133` 只列旧 codex 启动器，无法覆盖 `delegate` 派单。｜`D:/tmp/dispatch-relay-plan.md:100`「用 delegate 路径派单（不经 CLI 启动器）」；`PLAYBOOK.md:367` 长任务统一由指定 launcher 启动。

E16｜FAIL｜`artifacts/tools/relay-plan.md:161` 的半机检分类合理，但假定能获取审核期写集合和写者，但 `:61,104` 仅比 manifest，`:142` 只声明 `{path,sha256}`，同哈希还原、候选集外变异和写者身份均不由这些字节证明。｜`D:/tmp/dispatch-relay-plan.md:101` 审核席不得在工作树作变异探针；`ledger/README.md:139` 审核仅授权唯一报告。

E17｜PASS｜`artifacts/tools/relay-plan.md:129,142,162` 把现有严格词表接到必经派单检查，工具可复算词命中，语义等价表达仍不能靠词表判；半机检分类成立。｜`D:/tmp/dispatch-relay-plan.md:55,102` 既有严格词表与错误类；`tools/check-dispatch.mjs:8,45–49,79` `--strict` 位于首参数并启用改法词检查。

E18｜FAIL｜`artifacts/tools/relay-plan.md:163` 的半机检分类合理；一边承认思维不可核，一边以 `gap_max>5` 拒收，`:137,142` 无从把字节/mtime 推成连续推演计数，只有字段名。`DISCIPLINE` 也未绑定派前骨架生成和节数进度口径。｜`PLAYBOOK.md:169–173` 派前骨架、每节写盘、长期不动；`D:/tmp/dispatch-relay-plan.md:103` 目标是连续未落盘推演。

E19｜FAIL｜`artifacts/tools/relay-plan.md:40,164` 的最近三条一审总数可只读复算，但本错误的权威判断按连续两轮同一事实/模块，数目可下降同时同一事实继续失败。对二审只读轨迹也不能复算这项判断。｜`D:/tmp/dispatch-relay-plan.md:104` FAIL 不降继续跑；`PLAYBOOK.md:197–203` 同一事实连续两轮即先判方向。

E20｜PASS｜`artifacts/tools/relay-plan.md:142,165` 定义 `CITE` 的路径、行号、预期片段及结果，以批次 CSV 或原件校验引文，明示解释义务仍由人核，用半机检收口这部分。｜`D:/tmp/dispatch-relay-plan.md:52,105` 归因应回实际批表和原件；`ledger/BATCH_PLAN.csv:638` 可机读归属示例。

E21｜FAIL｜`artifacts/tools/relay-plan.md:166,171` 不可机检分类成立，但两个协议相冲：`:166` 主控只准粘贴状态，`:171` 允许带 `CITE` 的自由结论；均未指定该用户汇报的可审保存位置、写入时点和可核原文，审核席无稳定留痕核材料。｜`D:/tmp/dispatch-relay-plan.md:106,111` 覆盖汇报越权与软化未达标，留痕须回答谁何时写、审核怎么核。

E22｜FAIL｜`artifacts/tools/relay-plan.md:124,167` 的 `task_kind` 只检查自报枚举，无已废除阶段的业务识别。同一新产品任务用 `plan` 或直接标成 `code` 即可走同一条链。`ARG_REJECT` 拒绝两个词，未拒绝阶段行为。｜`AGENTS.md:65` 取消两个独立施工阶段；`D:/tmp/dispatch-relay-plan.md:107` 核复活阶段。

E23｜PASS｜`artifacts/tools/relay-plan.md:142,168` 规定原文路径、行、预期子串和找不到的拒绝；把义务段切分留语义审核，半机检范围成立。｜`AGENTS.md:67,71` 原文逐字、审核逐条回原件；`D:/tmp/dispatch-relay-plan.md:108` 核自造分支与切分。

E24｜FAIL｜`artifacts/tools/relay-plan.md:169` 的半机检分类合理；要求『任何规矩陈述』挂 `CITE` 再拒收，`:142` 却仅定义校验显式声明，无取得所有语句集合的方法，也无压缩/续会话标记与回读留痕；引用可读无法覆盖目标行为。｜`D:/tmp/dispatch-relay-plan.md:54,109` 压缩后回原件；`AGENTS.md:119` 机器不得解析中文散文。

## 候选 manifest 与 ADVANCE

M01｜PASS｜`artifacts/tools/relay-plan.md:57,194` 将基线定为 `TASK_OPEN` 时的 `git rev-parse HEAD`，包含未跟踪项；已保存到工作树但未提交的同目录内容变化以 HEAD 为比较基线，不因开单时已存在就被吞掉。｜`ledger/README.md:99–101,118` 候选内容变化触发复审，增量要有明确基线；`D:/tmp/dispatch-relay-plan.md:67` 候选绑定。

M02｜FAIL｜`artifacts/tools/relay-plan.md:57–59` 内容全覆盖是声明。『表格原文列』无具体路径/列定义；规则文件 `AGENTS.md`、`ledger/README.md` 的义务性改动不在定死的 `ledger/{…}` 列表，`MUTATE` 又是受本任务限制的展开。两处 relay 自有子树排除也未按产物角色限定，若其间有被审对象或可核内容便被整棵排掉。｜`ledger/README.md:99–103` 记录层只例举指针、勘误等，任一可核事实改动属内容层；`AGENTS.md:84` 派单五项须与当时原件一致。

M03｜FAIL｜`artifacts/tools/relay-plan.md:57,61` 给删除项 `{path,"deleted":true}`，却只定义 `git diff --name-only` 加未跟踪项为文件输入，没有明定如何区分基线中删除、路径重命名、`MUTATE` 中从未存在的路径，以及 staged/unstaged 各自的删除。仅有输出格式不能推出完整删除集。｜`ledger/README.md:127` 差异集须精确相等；`D:/tmp/dispatch-relay-plan.md:67` 每棒绑定输入候选。

M04｜FAIL｜`artifacts/tools/relay-plan.md:61,63,104,127` 只定义边界上的值与派单回填，没有冻结评审读取视图或全程版本约束；反例 A→B→A 时入口、出口及尾行可完全一致。逐文件哈希也没有同一时刻的原子快照，多文件交错变化可以令 manifest 对应混合字节。｜`AGENTS.md:79` 二审只在一审 PASS 且候选一致时调用；`D:/tmp/dispatch-relay-plan.md:61,67` 要求实审同一批字节。

M05｜FAIL｜`artifacts/tools/relay-plan.md:48,59,61–63,121` 只锁『最新报告』，没有核最新全量 PASS 所依据的历史一审报告字节和当前轮的完整依赖集。`fill.json` 既是内容层，又在 ADVANCE 后修改；没有不可逆完成事件或同哈希结算时点，完成后重读会因合法记账漂移。｜`ledger/README.md:92–95,101–103,134–135` 产品阶段通过后及时回填、判定字段属于内容层、候选一致才可复用；`D:/tmp/dispatch-relay-plan.md:64` 状态可重算。

## 会话、判活、并发与重启

C01｜FAIL｜`artifacts/tools/relay-plan.md:46,91` `LAUNCH{pid,started_at}` 必含 pid，而锁内先写 `LAUNCH`、锁外才 spawn。未定义尚无 pid 的预约记录，先写拿不到 pid，先 spawn 又不在互斥段。进程创建/落事件中间崩溃和 spawn 失败同样无结算。｜`PLAYBOOK.md:387` 一次只跑一个审核/整改；`D:/tmp/dispatch-relay-plan.md:62,66` 统一交接、pid 留痕。

C02｜FAIL｜`artifacts/tools/relay-plan.md:91,97,100–102` `ROUND_BUSY` 只按 task，跨两个 task 可同期开工，也可竞态绑定或 adopt 同一 `session_id`。无全局串行或 session 键上的原子检查与写入；任务命名也仅由用户输入字符串，不能保证同对象只能开一个任务。｜`PLAYBOOK.md:387` 并行需授权；`ledger/README.md:107` 任务粒度为一份被审对象；`D:/tmp/dispatch-relay-plan.md:65` 任务一一绑定。

C03｜FAIL｜`artifacts/tools/relay-plan.md:93,95,181` attempt 后缀能区分命名，但未定义唯一轮次分配、EXIT 后先 ingest 再 next 的互斥、迟到旧 attempt 拒绝与重复 ingest 幂等；重启 pid 消失后只补 `UNKNOWN`，不能从合法完成报告恢复。`:206` `readProc(pid)` 无真实启动时刻字段，`:95` 无法按记录的 `started_at` 拒绝 pid 复用。｜`ledger/README.md:110,114,133` 轮次证据只增、实际报告字节判完成；`D:/tmp/dispatch-relay-plan.md:66` 工具复算子进程事实。

C04｜FAIL｜`artifacts/tools/relay-plan.md:74,80–86,106,178` 无采样历史时的初始时刻、等待一个采样后如何解除或重发选择，以及 adopt 活进程的 `LAUNCH`/日志/尾行入口。`:83` 非零退出即 partial 与 `:84` 只要求退出码已记重叠。｜`D:/tmp/dispatch-relay-plan.md:75,79` 各情形有处置、在跑会话不断链；`ledger/README.md:114` 只认报告实际字节。

C05｜FAIL｜`artifacts/tools/relay-plan.md:100–102,129` 任意角色使用 `cooldown|429|满10轮` 作为换席原因，未规定持续用首个可用席、取剩余产物与转交；二审单一席无配额耗尽后的同一会话续期动作。也未把 `.session` 规则迁入唯一绑定。｜`ledger/README.md:84–88,107–113` 冷却才顺移并核已交付字节、会话固定；`PLAYBOOK.md:390` 二审额度耗尽按时间续同会话且模型固定。

## 第二事实源与单一表示

F01｜PASS｜`artifacts/tools/relay-plan.md:46,52,71,104` 建造报告只载 `seqs[]` 和 gate，`BUILD_DONE` 记报告指针、报告哈希和该次交付的候选哈希。施工数组未再抄进事件；一次交付的哈希引用与计算者分工明确。｜`AGENTS.md:14` 同一事实不得多处表示；`D:/tmp/dispatch-relay-plan.md:64,67` 允许工具记录唯一事实源，且交接需绑定哈希。

F02｜FAIL｜`artifacts/tools/relay-plan.md:34,40,46,50,142` 既以报告和 verdict 为事实源，又保存 `R1_PASS` 分流结论、`FAIL_COUNT` 和留痕原值的 ingest 副本。只验最新报告，未定义历史副本与历史报告冲突如何拒收；`VERDICT_READ` 事件字段缺 `role/mode/fail/fails[]`，而 :34 要读最近 `role=review2` 的 `RELAY_VERDICT` 事件。｜`AGENTS.md:14` 同一事实不得重复；`D:/tmp/dispatch-relay-plan.md:64,73` 状态唯一来源与可重算。

F03｜FAIL｜`artifacts/tools/relay-plan.md:48,50,66–68,124,127` 开单人工输入 seq、派单从用例反推 seq，`RELAY_SCOPE.items[]` 又声明 seq/id/files；无确定优先级或相等校验。两审核 scope 同哈希只证明声明相同，不能证明声明与实际施工范围或本批义务相同。｜`AGENTS.md:14,65,69` seq 归属从用例与目录反推，判据回原件；`ledger/BATCH_PLAN.csv:1,638,676` seq 与 id 是同一权威表行。

F04｜FAIL｜`artifacts/tools/relay-plan.md:52,71,111,115,121,157` 给 `evidence[] {seq,loc,test}`；`artifacts/B05/fill.json:3–9,818–823` 实际为 `rows[seq]` 下的 `loc/ev/status` 等字段，seq 697 的 `ev` 有两条不同断言，不能由一个文件名直抄。一个 seq 也可能同时包含已交付和未交付义务段。｜`ledger/BATCH_PLAN.md:208–212,223–226,245–249` 要字段状态、依赖、共享文件稳定锚点和可复跑证据，按义务段判；`AGENTS.md:80` 审核链同轮核 seq 与 loc。

F05｜FAIL｜`artifacts/tools/relay-plan.md:52,63,121,157–158` 只核路径行存在与测试文件名前缀，示例 gates 仅 `node_test/size_over_20k`，没有四校验器、未交付归属或实际断言收据。`:121` 直接记账、`:157` 又称有对账，两句之间无唯一写者和消费顺序。｜`AGENTS.md:20,80` gate、未交付归属与收口回填；`ledger/README.md:95` 账目和代码写入口分离、同一时刻只一写者；`PLAYBOOK.md:392` gate 不能信执行席自报。

F06｜FAIL｜`artifacts/tools/relay-plan.md:67–68` 规定两审只写同一个 `scope_sha256`，随后声称工具可直接列出两个 items 集合的差异。异值尾行只有摘要，未定义随各轮保留并可按摘要寻址的 scope 字节，旧集合可能已被新内容覆盖。｜`D:/tmp/dispatch-relay-plan.md:73–74` 状态位取源须明确，范围人工留痕要可核；`AGENTS.md:14` 需要一个可定位的权威事实。

## 模块边界与状态登记

D01｜PASS｜`artifacts/tools/relay-plan.md:204,206` `cli` 输出参数拒绝和命令路由，都随着移除 CLI 入口而失效；组合根注入和无 `extends` 在方案中有明确落点。｜`AGENTS.md:7–9` 依赖导出接口、共灭、函数注入与组合。

D02｜FAIL｜`artifacts/tools/relay-plan.md:46,91,97,204–208` `store` 拟登记 `@state-holder relay-event-log`。事件追加与事务锁可以同属持久化一致性，但任务锁、会话所有权跨 task、重启进程归属及进程预约的读写契约未列，登记不能核对全部状态读写者。｜`AGENTS.md:10` 代码内登记并核全部读写方；`D:/tmp/dispatch-relay-plan.md:80` 状态纪律。

D03｜FAIL｜`artifacts/tools/relay-plan.md:48,66,204,206` `tail` 的解析输出应同属报告协议解码，移除解析则各结构无法读；但 `:48` 的最后非空行正则只接受 BUILD/VERDICT，`RELAY_SCOPE` 又在同一施工载体而非另一个尾行。宣称三者共用单一解析器未定义哪一种输入结构可达。｜`AGENTS.md:7–8,12–13` 合同须可消费、单一权威、禁不可达及重复实现。

D04｜FAIL｜`artifacts/tools/relay-plan.md:34,38–40,204,206` `transition` 的状态及边拒绝应随移除链规则一同失效；目前分流逻辑一半由 `ingest` 写派生字段，一半由 `transition` 读，另有未定义的 `BLOCKED` 恢复和缺分流值路径。无法自证删除状态规则时不存在另一套判定。｜`AGENTS.md:8,12–14` 共灭、一个权威实现、禁无落点边。

D05｜FAIL｜`artifacts/tools/relay-plan.md:57,61,204,206,208` 移除候选清单会使规范字节与 `candidate_sha` 一起失效，范围方向明确。`:204` 却把 `manifest` 描述为「纯＋只读 fs」，`:206` 又说是输入到输出的纯函数；git diff 和读 fs 与哈希各由谁调用未定义，依赖图不能验证。｜`AGENTS.md:7–10` 导出合同、函数输入输出及状态读写一致。

D06｜FAIL｜`artifacts/tools/relay-plan.md:91,204,206,208` 移除 `liveness` 应使采样分类与进度状态一起失效，`ROUND_BUSY` 却由 `store` 的 `LAUNCH/EXIT` 提供，按 :91 仍正常工作。`readProc(pid)` 的注入返回无进程真实启动时刻，不能满足重连判别。｜`AGENTS.md:8,10` 逐真实消费端核共灭、状态可追溯；`D:/tmp/dispatch-relay-plan.md:75` 判活含处置。

D07｜PASS｜`artifacts/tools/relay-plan.md:127,132,204` `dispatch` 的五项头、范围块和期望字段共同生成一份可传给 launcher 的派单；移除派单组装，三项输出一起失效。此为职责边界，具体模板缺陷见 Q7。｜`AGENTS.md:7–8,84` 审核派单内容与真实依赖；`D:/tmp/dispatch-relay-plan.md:78` 工具负责拼单。

D08｜FAIL｜`artifacts/tools/relay-plan.md:129,132–135,160,204` `launch` 的启动守卫、父进程证据和 spawn 可以归属同一进程启动问题。现方案将守卫跨 `dispatch/check-dispatch` 和 `launch/launch-gate` 重复执行，且进程建立、`LAUNCH`/`EXIT` 登记与外部 launcher 的调用签名无定义，无法判定全部输出与读写方。｜`AGENTS.md:7–8,12–14` 依赖合同、共灭、单一权威；`tools/lib/launch-gate.cjs:14` 已执行同一严格派单检查。

D09｜PASS｜`artifacts/tools/relay-plan.md:66–68,204,206` `scope-audit` 的批次内检查、路径检查、范围摘要核验都随移除同一义务边界消失，输入明确来自 `tail` 对象并复用 `scope`；Q3 所列业务漏判仍成立。｜`AGENTS.md:7–8` 按输出和消费者判断范围模块的职责；`D:/tmp/dispatch-relay-plan.md:74` 区分机械范围与人工语义核对。

D10｜FAIL｜`artifacts/tools/relay-plan.md:204–208` 提出 20 KB 硬限、8 KB 目标和功能拆分，按职责分片有落地空间。方案未归属状态投影、收据校验、恢复协调、只增不改的版本分配等能力，因而无法按完整边界评估体积；「CLI 调用方或同目录测试」也不能证明生产公开面非零读者。`:142` 字段出现在表中不等于有读者。｜`AGENTS.md:7–11,13,134` 20 KB 按功能边界，审核核真实 import/调用和登记；`ledger/BATCH_PLAN.md:248` 仅测试调用单独列出。

## 一审三轮质量

A01｜FAIL｜`artifacts/tools/review-relay-plan-r1.md:17,23,61` 用三处哈希相同判 H1/H7 PASS。正文现仍只有 `artifacts/tools/relay-plan.md:61,104` 的当前值比对；r1 自己也指出漏面（报告 :57–58），却未把候选漏面和审中 A→B→A 反证传回 H1/H7。｜`D:/tmp/dispatch-relay-plan.md:61,67` 要同一实审字节；`ledger/README.md:101,134` 内容层与旧 PASS 失效。

A02｜FAIL｜`artifacts/tools/review-relay-plan-r1.md:20–21,30,33` 把事件、来源列、拒绝码存在视为 H4/H5/Q2/Q5 闭合；同报告 :68 已指出 adopt 不唯一，未回扣这些 PASS，也未核真实会话 id 与作者/审核隔离。现案 `artifacts/tools/relay-plan.md:91,97,100` 只增任务锁与检查名字，跨 task 竞态仍能推出。｜`D:/tmp/dispatch-relay-plan.md:64–65,73,76` 唯一状态来源、会话绑定和拒绝均须成立；`ledger/README.md:107–112,132` 会话粒度与隔离。

A03｜FAIL｜`artifacts/tools/review-relay-plan-r1.md:31,35–37` 对 Q3/Q7/Q8/Q9 认准路径闸、模板名、保留文件和模块名即 PASS。现案 `artifacts/tools/relay-plan.md:66,127,178–179,204–208` 仍缺 id↔seq、分角色权限与基线、实际在跑进程接管、公开面消费者。r1 :81 与 :82–83 自身对旧证据/入口也有保留，Q8 未体现。｜`D:/tmp/dispatch-relay-plan.md:74,78–80` 四题各自有实质落点要求；`ledger/README.md:111` 续审必须附变化范围；`AGENTS.md:7–10` 模块逐输出核。

A04｜FAIL｜`artifacts/tools/review-relay-plan-r1.md:47–53,102–110` 对 §7 采用概括加挑行方式，明确单判 04/06/09/11，未为其余每一条给分类、证据和机制判定。06/11 又用角色标签和推进式直接作结论；现案 `artifacts/tools/relay-plan.md:151,156` 正暴露该局限。｜`D:/tmp/dispatch-relay-plan.md:82–111` 逐行表，归类须以能否从产物复算为据；`:96` 方案和施工 PASS 均不可当批次收口。

A05｜FAIL｜`artifacts/tools/review-relay-plan-r1.md:28–29,95–100` 确实指出原始死边和 U1，但 :28–29 把 123、125 标成 `AGENTS.md` 行，`review-relay-plan-r1.md:40,113` 才给真正的 ledger 引用；`:97` 又将「零读者=0 的声明」算成立。现案 `artifacts/tools/relay-plan.md:206` 仍无生产调用点可供原件核对。｜`ledger/README.md:123,125` 实际行；`AGENTS.md:8,13,71` 用全部调用方、对原件核对、禁止无调用面。

A06｜FAIL｜`artifacts/tools/review-relay-plan-r2.md:10,15–21` 可核上轮哈希和整改编号数量，I1 仍用对照表条目全等代替文件/行段差异集合。`:26,30,85–87` 已记录仓库外旧启动器与无关 codex 阻塞风险却给 H2/H8 PASS，未验证合法 `LAUNCH` 下代写；现案 `artifacts/tools/relay-plan.md:132–135` 仍无报告产生者绑定。｜`ledger/README.md:118,132–133` 按差异集自算并报告文件/行段；`D:/tmp/dispatch-relay-plan.md:62,68` 交接单一、无旁路。

A07｜FAIL｜`artifacts/tools/review-relay-plan-r2.md:28,34,36,44,48,52` 把存在 `alive-idle`、三字段、尝试后缀、接管与唯一解析器写成消除。`artifacts/tools/relay-plan.md:82–86,91,115,178–179,204` 可直接反证长等待、pid 顺序、真实 fill、多轮接管和尾行冲突。`:52` 说逐模块共灭，实际引用仅列四模块。｜`D:/tmp/dispatch-relay-plan.md:75,77,79–80` 核处置、与账目的一一对应、在跑会话与模块；`ledger/BATCH_PLAN.md:208–211,247–249` 真正回填字段和证据。

A08｜FAIL｜`artifacts/tools/review-relay-plan-r2.md:32,38,69–71` 已正确识别从上一轮读 `fail` 的死边并认 U1 属用户，但 :71 把有状态目标的分支说成只指 S1，后续仍未处理越权默认。`:67` 仅查 `ledger/README.md` 无停派阈值，漏 `PLAYBOOK.md` 的方向判定。现案 `artifacts/tools/relay-plan.md:28,40,201` 仍发生两类问题。｜`ledger/README.md:123–125` 两条特例触发不同；`PLAYBOOK.md:197–203` 二次失败后的方向判定；`AGENTS.md:70,79,89` 选择与用户裁定。

A09｜FAIL｜`artifacts/tools/review-relay-plan-r3.md:6,9–21,41` 核当前 SHA 和七条文字，未出独立基线文件/行段差分；七条统一「I3 无」，未把更换分流依据、排除目录或事件变化追到消费端。`artifacts/tools/relay-plan.md:34,36,59,149` 的 `inc FAIL=1`、PASS/0 和排除域副作用可从同文件复核。6,935 B 本身无违规阈值，缺差异和反证使其不足以支撑 15 PASS。｜`ledger/README.md:118,131–134` 增量报告应给差异、沿用，对方案下游引用逐条核；`PLAYBOOK.md:148` 两审核同源且逐条表态。

A10｜FAIL｜`artifacts/tools/review-relay-plan-r3.md:24–38,41,43–47,49,54` 将文字未变等同仍成立，并以表格列出现次数断言零读者。方案实有 `artifacts/tools/relay-plan.md:249` 错位锚点、`:34` 两条缺陷分流、`:142` 字段无独立读写来源、`:28,201` 默认生效。报告 :49 称 §12.1 行号均与正文一致，:54 将待裁定默认分支列为可保留，均无原件支持。｜`AGENTS.md:8,13,70,71` 审核须见实际消费面并回原件，越权不可用选择覆盖；`ledger/README.md:125,131,134` 特例及下游引用核对。

## §12／§12.1 自述及锚点

Z01｜FAIL｜`artifacts/tools/relay-plan.md:232` 的 `:34` 确指最近二审，`:36` 确有四条举例；逐案代入显示 `inc FAIL/1→full`，以及 `inc PASS/0 + 漂移→未赋值`，所以四个例子与完整入边可达不等价。｜`ledger/README.md:123–125,134` 覆盖二审增量循环、全量单 FAIL 例外、漂移后改动重审。

Z02｜PASS｜`artifacts/tools/relay-plan.md:233` 指到 `:40` 的三值双比较和 `:160` 的『半机检』。取末三值 `2,3,3` 的两次比较为真，两处局部文义修订均可复核；E15/E19 的整体适用性另判。｜`D:/tmp/dispatch-relay-plan.md:53,84,100,104` 要误判可复现和明确分类。

Z03｜FAIL｜`artifacts/tools/relay-plan.md:234` 的 `:57,59` 分别真有候选三来源和两处排除，`:181` 中新报告路径确实落入排除域；『其余内容层六类』缺表格原文路径，整个排除域也不区分被审对象和中继产物，历史报告校验只见 :48 最新报告。｜`ledger/README.md:99–103` 内容与记录分层；`D:/tmp/dispatch-relay-plan.md:61,67` 推进、候选一致。

Z04｜PASS｜`artifacts/tools/relay-plan.md:235` 的 `:181,93` 与 `:195` 真有 `<role>-r<N>-<mode>-a<attempt>.md`，名称协议三处一致。『同轮每次重跑必分配不同值』仍由 C03 独立判。｜`ledger/README.md:110,133` 按轮次追加，报告模式可识别。

Z05｜FAIL｜`artifacts/tools/relay-plan.md:236` 的 `:76,113,198,199` 均能定位选择，S14 字段清单真实存在；S13 同时称『四态命名』又枚举 `alive-progress/alive-idle/alive-stalled/dead-partial/dead-finished` 五态，已登记不等于命名与分类一致。｜`AGENTS.md:70` 选择须标理由和替代；`D:/tmp/dispatch-relay-plan.md:75` 四个实际情形对应机读处置。

Z06｜PASS｜`artifacts/tools/relay-plan.md:237` 的 `:52,71,104` 确把 `seqs[]` 留在报告及同源透传，把 manifest 哈希引用记入事件；先前事件与报告都复制 `seqs[]` 的具体问题已移除。其他新旧事件事实重复见 F02。｜`AGENTS.md:14` 同一事实不得多处表示。

Z07｜FAIL｜`artifacts/tools/relay-plan.md:238` 指向正确的 `:149,59`，两类路径分开只解报告创建造成的恒漂移；从当前 manifest 字节不能推导评审期间无漂移，亦不能证明范围完整。｜`ledger/README.md:99–103,134` 可核事实变化触发重审，旧 PASS 作废。

Z08｜FAIL｜`artifacts/tools/relay-plan.md:243` 的 `:132–135` 确为四点，`:52` 确是载体分工，但『不受影响』把正文不变当门禁有效。`:134` 只按 LAUNCH 有无区分，合法轮次内的外部报告写入未绑定来源。｜`D:/tmp/dispatch-relay-plan.md:62` 交接三环都走一入口。

Z09｜FAIL｜`artifacts/tools/relay-plan.md:244` 的 `:74,78–84` 确为阈值和状态表，`:40,160` 分别为计数、父进程；非零退出且合法报告的重叠仍在 :83–84，『阈值未变』只支撑文本范围。｜`D:/tmp/dispatch-relay-plan.md:66,75` 判活落点有清晰判据和处置；`ledger/README.md:114` 只认报告实际字节。

Z10｜FAIL｜`artifacts/tools/relay-plan.md:245` 的 `:135,38` 确为 argv 子命令及拒绝点，外部命令并不受 argv 白名单管，`:133–134` 仍有链外直启与合法 report 产物归属问题。｜`D:/tmp/dispatch-relay-plan.md:68` 无逃生门、不得跳棒。

Z11｜FAIL｜`artifacts/tools/relay-plan.md:246` 的 `:76,81,86` 分别是选择指针、静默态以及进度信号。静默超过阈值仍会进入 stalled，不能从行未改得出 Q4 成立。｜`D:/tmp/dispatch-relay-plan.md:75` 静默正常与僵死需分别有判据、动作。

Z12｜FAIL｜`artifacts/tools/relay-plan.md:247` 将 `:110` 当 JSON 落点，实为 `relay status --task <id>` 命令，JSON 在 `:111`；`:115` 的三字段直抄虽真实存在，仍无实际 `ev/status/depends` 映射。｜`ledger/BATCH_PLAN.md:208–212,247–249` 真实状态、证据和义务段字段；`D:/tmp/dispatch-relay-plan.md:77` 主控无需再解析报告。

Z13｜FAIL｜`artifacts/tools/relay-plan.md:248` 的 `:36` 确有四例，但 `:34` 改的是决策条件而非单纯说明，`inc FAIL=1` 与 `inc PASS/0` 会改变后继可达性，直接影响 A3。｜`ledger/README.md:123–125,134` 权威循环、例外与失效边。

Z14｜FAIL｜`artifacts/tools/relay-plan.md:249` 所指 `:177` 只说旧报告原样保留，『一律不能』在 `:179`；`:174` 是开句，旧入口拒绝在 `:176` 及 `:132–134`。写入规则 `:181` 确有 attempt，但在跑接管缺链依旧。｜`D:/tmp/dispatch-relay-plan.md:79` 旧报告与在跑会话不可因迁移失效；`ledger/README.md:114` 以报告实际字节判完成。

Z15｜FAIL｜`artifacts/tools/relay-plan.md:250` 指向的 `:204,206,208` 分别确有解析器、三个注入点、四模块共灭叙述。`:48` 的尾行正则未包含 SCOPE；`:91,208` 对去掉 liveness 后 ROUND_BUSY 是否仍有效说法相冲。只确认未加解析器名称不成立。｜`AGENTS.md:7–10,12` 审核核真实调用链、共灭及单一权威。

## U1 权限归属

U1｜FAIL｜`artifacts/tools/relay-plan.md:28,42,186,201` 已给 `R2_FIX_ONE` 配置可执行默认：变字节先 `R1_INC`。同一文档又说尚待确认。前置一审改变了用户规定的下一棒，标 `[选择]`/「待确认」未消除默认边。反向默认直跑新字节也违反 H7；U1 的归属是用户对两条要求的冲突裁定，方案作者和主控均无定值权。｜`ledger/README.md:125`「整改后直接再跑二审全量」并明确「跳过一审增量→二审增量环节」；`:134`「整改产新字节旧一审 PASS 作废」；`AGENTS.md:70,79,89` 只有原件未定才可选择，二审仅受同候选一审 PASS 后调用；`D:/tmp/dispatch-relay-plan.md:67` 二审只对一审 PASS 的同一哈希执行。

## 结论

二审全量判定为 **FAIL**。PASS 18 项，FAIL 90 项。计数按本报告编号，每个编号计一次，共用根因可同时触发多个判据。

推进条件的实审字节归属、增量分流、并发启动、回填映射与 U1 裁定权均有阻断。三轮一审的引用与判定分别在 A01—A10 核对，§12／§12.1 逐条在 Z01—Z15 核对。

本轮依据候选、原件及一审记录作方案评审。候选哈希与字节数已独立复核。三轮一审质量按已落盘报告判断，前两版候选的字节差异未据报告自述当成实测。本轮未运行构建、测试或提交。

RELAY_VERDICT {"role":"review2","mode":"full","verdict":"FAIL","pass":18,"fail":90,"fails":["H1","H2","H4","H5","H6","H7","H8","Q1","Q2","Q3","Q4","Q5","Q6","Q7","Q8","Q9","S00","S02","S04","S05","S06","S07","S08","S09","I1","I2","I3","I4","S10","E01","E02","E03","E04","E06","E08","E09","E11","E12","E13","E15","E16","E18","E19","E21","E22","E24","M02","M03","M04","M05","C01","C02","C03","C04","C05","F02","F03","F04","F05","F06","D02","D03","D04","D05","D06","D08","D10","A01","A02","A03","A04","A05","A06","A07","A08","A09","A10","Z01","Z03","Z05","Z07","Z08","Z09","Z10","Z11","Z12","Z13","Z14","Z15","U1"],"candidate_sha":"E4E5FC442EEEFF11D0B4D3A83E0B9B1E25F2834E3F2346F4034A257550BD7FCC"}
