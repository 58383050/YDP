# B05 M5 方案二审增量 r9

## 结论

**FAIL，阻断2项，观察2项。** 本轮只判F8-01/F8-02整改及r23—r25新增/改动的直接影响面，不重开全量覆盖。旧的半提交窗口与提前完成判据已被新契约挡住，但新增定向回调漏掉实际执行轮，claimNext守卫又与既有atBoundary形成永久让位环。I4另判增量资格作废、下一轮须全量。仅写本报告；其余目录只读，不运行构建、测试或提交。以下为当前字节、实际源码调用顺序及原义务的静态反证，不冒充测试已运行。

## 增量范围与指纹

当前对象`artifacts/B05/m5-plan.md`实测：137837 B／681行／SHA-256 `f14fc141668f1bc07777c4dc014cc481de471d7f8f3b69d2fded459466b5a23b`。正文不含末行及其前导CRLF：137719 B／679行／`9133e39c605161d940f4508b53b3273ed9e2b7ee685feb7fc07bad498b81216e`，与派单、末行均一致；若保留该前导CRLF则137721 B／680行／`945b2012e7dcbe427ff1d92a5436991a9daf8b74244e3a45efa438d7fb67ced1`。

基线D:/tmp/m5-r23-before.md实测132391 B／680行／`34a5f59d0189f784ed7b9764e9cdde933ec227ca3a156a9f8f6323087d0eb3e7`，正文132273 B／678行／`9ab23052d2e6de328918d1171584f2d5f29ec898e86939d1191c1d77cecdeda6`，吻合r8对象。中间快照r24-before为134484 B／680行／`b68923924b55866598b5903ae3a091c3abf4c7469c82ac00e296deb8e0d3ca33`；r25-before为136320 B／681行／`7cc57e6c7952bfeb74e10e0ea01e5ef21b9eb967dddf469df7c0f7ac2c63918d`。差异仅用于定位本轮影响面，判据回当前方案、原义务及源码。

## I1—I4

### 三组改动分别判定

| 改动组 | 结论 | 当前方案依据与反证范围 |
|---|---|---|
| 2.1 F8-01／单事务写点 | 原子提交核心闭合；重启后执行可达性仍未闭合 | `artifacts/B05/m5-plan.md:419`、`:488`、`:509—510`、`:513`、`:652`明确新建/复用均在同一withTransaction内，以实得task.round_id追加关联；独立bind符号实测0。任务/关联提交前的旧窗口已消除。`:419`、`:618`从COMMIT后到唯一执行的保证仍受新claimNext守卫与既有atBoundary交互影响，见F9-02。 |
| 2.2 F8-02／完成闸第三条件 | 原提前完成反例已阻断；终态唤醒闭合不完整 | `:98`、`:179—190`、`:553`一致为同画师×相关轮的三条件与关系，第三项复用hasUnsettledRescanForArtistRound。origin=C且零候选时，queued/running/failed_retryable均使settled=false。新增回调却只传origin，执行轮上的running相似轮会漏求值，见F9-01。 |
| 2.3 r25／过滤域与结构守卫 | 未通过 | `:203—204`过滤域已改为crawlRoundId，null/无匹配零写、不按crawl closed早退；`:245`、`:416`、`:509`、`:522`、`:619`参数名一致，旧roundId参数实测0。但定向调用集合小于第三条件受影响集合；只改claimNext、不改同一调度职责内的atBoundary可使合法普通任务永久让位，见F9-01/F9-02。 |

### F8-01 三断点独立推演

现行`src/server/db.js:21—40`提供同步withTransaction：深度0 BEGIN IMMEDIATE，嵌套SAVEPOINT；fn成功才提交，异常回滚。方案`:419`明确复用active T1和新建分支都在该事务写(E,task.round_id)，T1属H1则写(E,H1)，不是请求中新开的H3。单进程同步事务内没有await把半成品交给drain；新任务只能在事务提交后被认领。对既有T1，COMMIT前它原先的行仍存在，不应说成被隐藏；同步事务执行和当前调用次序阻断了本进程drain中途插入，新关联失败不会半提交。

| 具体断点 | 退出后的持久事实 | startup.register→queue.recover→执行者 | partialReleaseEligible与结论 |
|---|---|---|---|
| 新任务INSERT后、关联INSERT前 | 本事务新T及关联均回滚；E的此前running仍在 | startup可按原调用面另建普通任务；queue.recover把E回queued；之后真实enqueueRescan取E时，ensureTask同事务复用实得任务或新建并追加关联 | 旧H没有一条可被drain拿走的半提交新T；普通startup任务若落C，E.origin=C仍阻止提前发布。不能据此声称普通runTasks负责认领E。 |
| 关联INSERT后、COMMIT前 | 新建分支两者回滚；复用分支保留原有T1、只回滚本事务新加关联，原有已提交关联保留 | E仍由queue.recover回queued；后续执行E的ensureTask在事务内补齐该次实得关联 | 本次没有实际执行E后漏写关联的路径。方案断点表“任务皆不存在”应限于新建分支，复用分支措辞见O9-01。 |
| COMMIT后、executeTask前 | T与(E,T.round_id)同时存在，E仍running | startup可复用T；queue.recover令E queued；普通claimNext按新守卫跳过queued T，本应由enqueueRescan认领E再ensureTask复用T执行 | 不再出现旧反例的“读到T但缺(E,H)”；查询能命中执行轮，E未done时不允许H部分发布。但“enqueueRescan一定可达、T只执行一次”不能直接推出，F9-02给出可达反例。 |

上述是契约与源码的静态重走，未运行子进程断点试验。`:618`具名列出断点台架；不能将这份台架设计写成已跑过的证据。

### I1 改动完备性

逐行比较三个相邻快照与当前文件，实际改动集中于事务写点/登记/职责/依赖/选择、完成闸供货、定向回调、claimNext守卫、683/684验收及指纹。r8基线→当前候选的差异区间（当前行号）恰为`:98`、`:187`、`:203—204`、`:245`、`:265`、`:416`、`:419`、`:488`、`:509—510`、`:513`、`:522`、`:553`、`:559`、`:618—619`、`:652`、`:663`、`:681`；相邻三份快照的差异均落在这个集合，未发现集外方案字节被改。此结论来自读取快照比较，不是采信整改申报或推断源码已经施工。所有应同步的写点与参数名大体已改，仍有以下应改未改：

- `:416`、`:509`、`:522`及`:619`：重扫终态消费者只求值origin，不枚举同一E实际执行轮对应的running相似轮（F9-01）。
- `:510`的调度变化没有同步到既有`scheduler.atBoundary`对“可执行高优先级任务”的读取，`:419`、`:618`亦缺该交互反例（F9-02）。
- 记录层的复用分支断点说明、完成条件摘要与指纹载体引用尚需同步，见O9-01/O9-02；不与行为阻断混计。

### I2 红→绿复现

F8-01的原坏窗口由`:419`同事务新建/复用＋实得task.round_id挡住；COMMIT后读到的是完整关联，不能再令executionPending因缺写而误为false。F8-02的原反例中，C/A任务全done、零候选、E.origin=C且E未终态：第一二条件真，第三条件假，三者与得到false，`:187`阻断complete，`:619`同时覆盖三种队列态及重启后回queued。无关旧E、异画师E因同一查询的artist与origin/execution谓词不命中，仍不阻断；closeIfIdle可以关crawl轮而不把SIM完成输入改为true。

原反例的错误放行已转绿，但修法新增的“后续一定完成/一定执行”保证未转绿，分别见F9-01/F9-02；不能以局部挡住旧反例判整个增量PASS。

### I3 消费端反证

`ensureTask(...,rescanId)`的唯一关联写者登记在repository，scheduler委托，engine只传entry.id；startup不传rescanId的现行调用面未要求改字面，未增加独立bind写路径。hasUnsettledRescanForArtistRound仍为唯一查询，发布闸与roundSettledOf共同消费；没有新队列状态或轮映射表。定向runPending/onRescanSettled全文参数均为crawlRoundId，旧roundId参数0残留，engine/gates不import SIM，由main注入。

消费端仍有两项实质不一致：重扫范围读面含origin与所有execution，终态回调却只有origin（F9-01）；claimNext的可执行集合排除受控queued T，而atBoundary的高优先级集合仍包括它（F9-02）。因此I3不通过。关联唯一写者/无第二发布器的结构方向成立，不能抵消这两条行为反证。

五项要求在本增量直接影响面上的独立判断：功能完整不成立（下述可达反例涉及684/686/687及其完成/通知消费者）；接口依赖仍以repository导出、main回调注入为界，没有要求engine/gates深引用SIM；单一职责、函数组合方向成立，事务写归repository、调度仍归scheduler、无新增extends；`:488`登记的持久关联只换唯一写点，没有新模块可变态或第二轮状态机。当前repository/scheduler/gates分别19819/6953/4678 B，`:513—514`仍要求repository追加前同批按port_observation功能拆分，不允许压缩/生成绕过/--no-verify/改阈值；未来施工体积不作预支PASS。origin、execution、queue.status分别表达提交归属、实际承载、队列生命期，信息不重复；mark/apply/四入口共用同一重扫查询，apply仍是唯一发布器。修法应在现有重求值与调度职责内消除集合不一致，不能另加轮映射、定时补洞或第二执行器。

### I4 增量资格

**增量资格作废，下一轮须全量。** 依据当前相对基线的字节差异：`:187`给完成判据新增第三条件，`:510`给普通任务认领新增执行排除判据并新增职责条目，`:203—204`新增定向求值分支。属于非代码对象“新增判据／改条目结构”，符合`ledger/README.md:130—131`作废线。此处按最新派单只审本轮增量并作流程判定，没有擅自改做本轮全量，也没有据此重开历史条目。I4是后续审核范围要求，不单独凑成一条无功能反例的阻断。

## 阻断（逐条）

### F9-01　E终态只唤醒origin，未唤醒同一前提覆盖的执行轮

**方案位置＋违反项：** `artifacts/B05/m5-plan.md:187`、`:203—204`、`:245`、`:416`、`:509`、`:522`、`:619`。最高要求1；GM-301（684）全部完成要提示、GM-304（687）不重开也自动继续，以及同链GM-319/320。第三条件的受影响域是origin或任一execution，实际终态消费者却只传entry.origin_round_id；过滤本身写对了，调用覆盖范围仍过窄。

**可达反例（实际执行轮H零候选，不依赖夹具）：**

1. A的增量轮C通过真实startup任务取数[]并done，C可closed；不要求此前创建过任何SIM轮。真实queue.submit(A)登记E，origin=C。无活动增量时，engine.js:198—214认领E、开H；新ensureTask在一个事务内创建T_H并写(E,H)。
2. 将H的真实fetchRecords保持pending，此时GET瀑布流创建S_H，relatedRoundOf取最新登记任务T_H所属H，故S_H.related_round_id=H。可以是空页集合或全复用旧页，必要页对已经终态。T_H尚running、E尚running，runner等待。
3. H真实取数返回[]，`engine.js:147—148`先完成T_H并执行afterTask；在这个任务完成求值点运行runner，第三条件仍被E.running＋(E,H)命中，S_H不能complete。H可以按未改的closeIfIdle关闭（零未定任务、零待发布），这不改变上述SIM判据。
4. 随后`engine.js:218—219`才将E置done。方案入口3做artist全域advance，但本例没有候选、没有新发布事件；接着严格按`:416`调用onRescanSettled({artistId:A,crawlRoundId:C})。`:522`原样转给runPending，`:204`只选related_round_id=C的running轮。若没有S_C，本次零副作用；即使有S_C也仅完成S_C，**S_H不被选择**。
5. E、T_H都真正终态、S_H页对也终态，却仍running，不发其唯一complete。其它已声明入口均不能自动兜底：任务完成求值先于E.done；本例没有发布；resume只在重启；没有下一次GET或轮询。不得以一次未声明的全量runPending补调假定闭合。若origin为null而execution=H，当前回调还会按`:204`直接返回，漏唤醒同理。

**核法／闭合要求：** 在真实queue→engine→GET→runner链中挂起H取数、先完成一次“E仍running”的求值，再让其零结果结束；从真正入口3触发，断言S_H及受该E关联影响的其它running范围都能被同一完成权威重新求值并各自只complete一次。重求值范围须由现有origin/execution事实供给，不造第二映射缓存；仍按artist×相关crawl轮过滤，null/无匹配零副作用、无关轮不完成、closed不早退。覆盖全复用/零候选、origin=null、有多个历史execution、重启，不能直接手调runPending(H)当作生产入口的证据。`:619`当前只断言S(C)完成，未覆盖S(H)。

### F9-02　受控queued任务被claimNext跳过，却仍令普通任务在atBoundary永久让位

**方案位置＋违反项：** `artifacts/B05/m5-plan.md:419`、`:509—510`、`:618—619`，直接影响现行`src/server/crawl/scheduler.js:72—90`、`engine.js:135—141`、`:182—204`。最高要求1；本轮要求的两种执行顺序和唯一执行可达性，以及GM-303/304持续后台执行。新增守卫只修改claimNext的可执行集合，未同步作品边界的高优先级读取；不能由“跳过后交给executeRescanEntry”推断E必能被认领。

**具体COMMIT断点＋重启序列：**

1. A已勾选（任务档1），B有合法artist_fetch_scope、当前未勾选；其新建普通任务按现行scheduler.js:61为档3。此前的增量任务均done，无active incremental；真实queue.submit(A)→enqueueRescan认领E→开H→ensureTask同事务提交T_A(queued，H，档1)及(E,H)。在**COMMIT之后、executeTask之前退出**，E持久为running。
2. 重启`startup.register()`：A复用已提交T_A；B没有active任务，`startup.js:11—16`在增量轮R真实创建T_B(queued，档3)。`queue.recover()`把E回queued，关联保留。这些行全由真实入口产生，没有预填任务或手改状态。
3. **先runTasks：** 按`:510`的新守卫，claimNext跳过T_A（E未done）；现行scheduler.js:74仍会选可执行的T_B，将其置running。B取数正常成功返回至少一条记录。engine.js:138—139在处理记录前调用atBoundary。
4. **让位环：** 未改的scheduler.js:86—88读取所有queued任务，其中仍有被guard挡住的T_A；A档1高于B档3，故把T_B置yielding并返回。engine返回drain；下一次claimNext仍跳过T_A、又认领yielding的T_B。B从同一record游标再取数、再见T_A、再yield。循环不消费一条记录，没有外部失败也不能完成B，runTasks不能正常收尾；E始终queued、T_A始终未执行。
5. **先enqueueRescan亦不能救：** 重启后已有T_B queued，engine.js:198的countActiveIncrementalTasks>0使其在认领E之前返回；再runTasks即进入同一让位环。即使并发再次kick队列，T_B的queued/running/yielding均在repository.js:10、:68—72的active incremental集合内，仍挡E。因此是可达闭环，不是泛称“可能没人认领”。

状态始终非终态，原全轮guard和closeIfIdle不会因此谎报结算；但它们正确地保持未完成，并不能补偿调度永不前进。`:419`、`:618`的“跳过T→队列认领E→执行一次”缺少B这一合法普通任务的直接交互，当前正向断言不能证明顺序无关。

**核法／闭合要求：** 从上述真实提交断点重启，用A档1、B新任务档3、B一条合法记录构造；分别调用两种顺序，观察B.record游标真实推进、runTasks能返回、E能经唯一executeRescanEntry被认领且T_A不重复执行。既有作品边界仲裁应与新认领守卫消费同一“当前可执行”判据，不能复制另一份SQL/优先级状态机，不能让被转交给队列的任务持续制造抢占；关联done、无关联普通任务仍可按原档位调度。修到具体调用面与具名验收，不以“E最终必被认领”的断言替代可达路径。

## 观察项

1. **O9-01　断点表须区分新建与复用。** 方案`:419`、`:618`的前两断点“任务/关联皆不存在”只适用于本事务新建T。复用已提交T1时回滚应保留T1及旧关联，仅撤销本次未提交的(E,T1.round_id)；“COMMIT前任务不可见”也只指新建行。当前原子写入契约本身正确，本项按文字适用范围观察处理。核法：新增与复用各列三断点，取已有T1/H1时验证rollback不删T1，commit只追加(E,H1)，不绑请求H3；不要据绝对措辞修改合法普通任务或已有任务。

2. **O9-02　摘要及指纹载体指针滞后。** 方案`:651`的完成输入摘要仍只有任务/残留两条件，应与`:187`、`:553`第三条件同步；`:676`仍称整文件实测另记于remediation-r22末行，当前对象的正确载体实际是remediation-r25末行。当前候选与正文实测均吻合派单，故不是“对象指纹变更”阻断；只记文本/指针观察。核法：按同一三条件检查摘要，并把指针指向实际载有137837/681/f14fc141…的记录。当前17标题、16选择、1处M5_PLAN、CRLF=681、孤立LF/U+FFFD/BEL/其它非法C0均0，683/684改动表行各3个未转义竖线；无文本破坏据以另立阻断。

REVIEW_INC_R9: FAIL blockers=2 observations=2
