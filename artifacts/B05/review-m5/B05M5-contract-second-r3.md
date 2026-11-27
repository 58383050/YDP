PLAN_SHA=f1ad2977ff80125a58e7c98f4f879905a780907b16233b6491c01f1eed68ece4

## §1 必审项

| 编号 | 必审项 | 判据 | 判 | 证据 |
|---|---|---|---|---|
| C01 | 功能完整·seq 覆盖 | 本批每个 seq 有可运行证据（文件:行 / 用例名 / 命令+实际输出），不接受施工声明或计划 | FAIL | 28 个适用 seq 均有模块及测试类登记，124/125 各有不涉及依据。E16 实测 18 个测试类路径，实存 0，seq 前缀 0。目前只有声明。按清单判可运行证据尚缺，B01。 |
| C02 | 功能完整·逐句义务 | §2 每行给判（in / partial / out / 非义务），out 与 partial 必须附反例；判非义务须写理由 | FAIL | 58 行全部从 30 个规则 id 复取。21 in、29 partial、1 out、7 非义务。§2 与 §3 逐行对应，partial/out 逐条指向下列只读命令及实际输出。 |
| C03 | 模块化·依赖方向 | 消费方只认导出签名与事件契约，不深引用对方内部路径、不读写对方内部字段 | FAIL | check-contract 报 214 条边有效。E18 显示 exports 均为名字，字段中没有签名。E05/E07/E10/E11/E13 显示关键事件、启动、发布边未闭合。只凭成员名无法检验载荷与调用输入。B06、B08、B09、B11、B15。 |
| C04 | 模块化·单一职责 | 每个模块只承载一个问题（不是只有一份输出）：列出全部输出（返回值／事件／写库／通知），移走该模块承载的问题，全部输出一起失效＝一个职责；存在「该问题不存在时仍需该输出」＝过载，不通过。单返回值但字段分属两个 seq 族同样过载；多通道共灭同样合规；输出数量不构成判据。变更理由表（导出→触发条件→来源 seq）与共灭性清单为必备证据，证据引 `contract.json` 的 `exports`/`changeReason`/`seqs` 字段，不得只引方案职责自述。规格／方案文档章节同受此判。不得以导出个数、句中有无「还」、动词个数作通过或否决依据。**判定主体＝审核席**（一审全量、二审全量与增量均须判）：主控与机检只提供候选信号（seq 数、依赖数、导出数排序），不作通过或否决结论 | FAIL | 下列 67 个模块逐一引出 exports、changeReason、seqs 与消费者反证。53 个共灭，14 个有独立输出，归在 B17–B27。 |
| C05 | 模块化·组合优先 | 新增代码不得出现 extends；复用走函数注入、事件或组合根装配 | 通过 | 契约为工厂、函数、数据与事件组合。rg -n extends artifacts/B05/m5/contract 无输出，退出码 1。判定覆盖候选声明。 |
| C06 | 模块化·状态纪律 | 全局/模块级可变状态只允许方案登记在案的持有者，未登记即违规 | FAIL | index.json:8–72 有 9 条持有者记录。库内相似轮／对／簇由 SIM/REPO 写，DPY 边界和决定由 DPY/REPO 写，重扫提交轮和实际执行轮由 crawl/repository 的对应操作写，drain 串行门与两处订阅句柄均有归属。应用和页面均依赖会话创建，登记给一套游标／消费集合。writeSimilarityCursor 的状态入参与唯一推进入口未对上，subscribeApplied 亦缺对应公开面。E11/E18，B11/B15。 |
| C07 | 模块化·体积上限 | 本批涉及的每个代码文件 ≤20000 B；本批新增或修改的规格/方案文档同样 ≤20000 B（单份超限只能按功能边界拆分为多份，主索引只留索引与归属）；`artifacts/` 下的历史证据（整改报告、断言脚本、整改前快照）按「证据只增不改」保留、工具生成的审核清单（`review-checklist-*.md`）由生成器决定体积，两类不受此限；超限只能按功能边界拆分 | 通过 | node tools/check-contract.mjs artifacts/B05/m5/contract 实测 PASS CONTRACT modules=67 seqCoverage=28/28 na=2 deps=214 files=9。实测九个 JSON 最大是 similarity.json 12303 B。 |
| C08 | 禁止补丁套补丁 | 同一业务规则只有一个权威实现，无覆写、旁路、兼容层、后置迁移修缮 | 通过 | 契约保留一处候选发布门，恢复依赖同一 partialReleaseEligible，视图与比较调用同一 orderKeys，轮完成和 DPY 标记的持久写者分别唯一。见 crawl.json:119–164、similarity.json:158–201、waterfall.json:50–71、index.json:8–42。会话的两个创建调用面见 C10。 |
| C09 | 禁止给不存在的东西加判定 | 不放零读者公开面，不对上层已保证的不变量重复校验，不写不可达分支 | FAIL | E19 显示新列 createPortObservationRepository、downloadFilterOf 无消费者。web/main 与 wiring/main 将备注明定为内部入口的 bootstrap 和 entrypoint 写成 exports，且无消费边。存量同名接口与库内方法仅凭本表零边不能判新增公开面。B16。 |
| C10 | 修改空间 | 同一事实不在多处重复表示；一个小改动的波及面与改动量相称 | FAIL | E11 给出 web/main 和 web/waterfall-page 两个 createSimilaritySession 生产调用面，index.json:44–50 只登记一套完成消费状态，未约定页面向哪一个共享实例订阅。E09 显示页面和确认工厂同时列两个组件消费，未确定由谁装配。B11/B16。 |
| C11 | 反例完备 | §3 每槽给出判定与理由；§4 另提不少于 3 条清单外可达反例，一条提不出视为未审 | 通过 | §3 的 58 槽全部给判和理由。§4 另列三条正常调用可触发的契约反例，均未排除。阻断按根因在 §5 汇总。 |
| C12 | 判定边界 | 判定只覆盖 本清单 + 方案正文 + 原件；不得引用二审历史报告作为判据来源 | 通过 | 九个契约 JSON 是审查对象。义务以 02 原件和共用清单为据，未引二审历史报告。PLAN_SHA 依文件名排序、名称与字节以 NUL 分隔复算。sourceHash/bodyHash 复算见下。 |

### 证据命令与实际输出

E01–E20 是在仓库根执行的契约静态复查。每条 E 编号在输出中对应一行。它们证明候选声明的边、归属或缺口，§2 的 `in` 和 §3 的 `已排除` 指义务在契约层有对应承载，不代表运行结果。E16 另核对声明的测试路径是否存在。`@B06` 和 `@B08` 的依赖归属保留。此处的阻断指契约供货或消费面未闭合。

```powershell
@'
from pathlib import Path
import hashlib, json

root = Path('artifacts/B05/m5/contract')
files = sorted(root.glob('*.json'))
docs = {p.name: json.loads(p.read_bytes()) for p in files}
mods = {m['id']: m for d in docs.values() for m in d.get('modules', [])}

def uses(module, edge):
    return edge in mods[module]['dependsOn']

def readers(edge):
    return sorted(m for m in mods if uses(m, edge))

def owners(seq, kind):
    return sorted(m for m, d in mods.items() if seq in d['seqs'] and (d['kind'] == 'test') == (kind == 'test'))

def evidence(number, *facts):
    print(number, *facts)

fingerprint = hashlib.sha256(b''.join(p.name.encode() + b'\0' + p.read_bytes() + b'\0' for p in files))
print('PLAN_SHA=' + fingerprint.hexdigest())
print('SIZES', [(p.name, p.stat().st_size) for p in files])
evidence('E01', uses('similarity/executor', 'waterfall/repository#artistOf'),
         readers('similarity/executor#ensure'), owners(675, 'test'))
evidence('E02', readers('similarity/comparator#alignedHitOf'),
         [d for d in mods['similarity/comparator-test']['dependsOn'] if 'vectors' in d])
evidence('E03', owners(682, 'prod'), owners(682, 'test'))
evidence('E04', uses('waterfall/routes', 'similarity/runner#startForSelection'),
         uses('similarity/runner', 'similarity/admission#warmAdmitted'),
         [m for m in ('crawl/engine', 'similarity/admission', 'wiring/similarity') if '@B06' in mods[m]['notes']])
evidence('E05', readers('similarity/repository#listLiveClusters'),
         readers('platform/artist-panel-stream#WATERFALL_CHANGED'), readers('web/similarity-session#publishWaterfallEvent'))
evidence('E06', [d for m in owners(686, 'prod') for d in mods[m]['dependsOn']
                 if any(k in d.lower() for k in ('priority', 'foreground', 'yield', 'download', 'search'))])
evidence('E07', readers('similarity/runner#resume'), readers('crawl/queue#recover'),
         readers('crawl/gates-recovery#recoverPartialRelease'))
evidence('E08', readers('waterfall/repository#recoveryOf'))
evidence('E09', [d for d in mods['web/waterfall-page']['dependsOn'] if 'dpy' in d or 'context-menu' in d],
         [d for d in mods['web/dpy-confirm']['dependsOn'] if 'dialog' in d or 'context-menu' in d],
         readers('dpy/computation#createDpyComputation'))
evidence('E10', readers('dpy/computation#resume'),
         [d for m in mods.values() for d in m['dependsOn'] if 'accountBoundaryOf' in d or 'identity' in d])
evidence('E11', readers('web/similarity-session#createSimilaritySession'),
         readers('web/similarity-session#subscribeWaterfallEvents'), 'subscribeApplied' in mods['web/similarity-session']['exports'])
evidence('E12', readers('dpy/repository#listMarkers'), readers('waterfall/filter#applyBoundary'))
evidence('E13', readers('crawl/gates-release#applySimilarity'), readers('crawl/gates-release#markScanComplete'))
evidence('E14', [d for m in owners(1041, 'prod') for d in mods[m]['dependsOn'] if 'notif' in d.lower() or 'a01' in d.lower()],
         '@B08' in mods['web/similarity-session']['notes'])
evidence('E15', mods['web/waterfall-page']['dependsOn'],
         [d for m in owners(1068, 'prod') for d in mods[m]['dependsOn'] if any(k in d.lower() for k in ('anchor', 'refresh', 'view'))])
tests = [m for m in mods.values() if m['kind'] == 'test']
evidence('E16', len(tests), sum(Path(m['path']).is_file() for m in tests),
         sum(Path(m['path']).name[:1].isdigit() for m in tests))
evidence('E17', owners(757, 'prod'), owners(757, 'test'))
evidence('E18', sorted({type(e).__name__ for m in mods.values() for e in m['exports']}),
         sorted({k for m in mods.values() for k in m}), mods['similarity/comparator']['exports'])
evidence('E19', *(readers(edge) for edge in ('crawl/port-observation-repository#createPortObservationRepository',
         'waterfall/filter#downloadFilterOf', 'web/main#bootstrap', 'wiring/main#entrypoint')))
evidence('E20', readers('wiring/similarity#createDpyFoundation'), readers('wiring/similarity#createSimilarityDomain'),
         readers('web/waterfall-api#markDpy'), readers('web/waterfall-api#fetchSimilarityRound'))
'@ | python -B -
```

```text
PLAN_SHA=f1ad2977ff80125a58e7c98f4f879905a780907b16233b6491c01f1eed68ece4
SIZES [('crawl.json', 8244), ('db.json', 1732), ('dpy.json', 4520), ('index.json', 8676), ('platform.json', 586), ('similarity.json', 12303), ('waterfall.json', 9482), ('web.json', 5844), ('wiring.json', 3800)]
E01 False ['similarity/admission', 'similarity/artist-scope-test', 'similarity/runner'] ['similarity/artist-scope-test']
E02 ['similarity/comparator-test'] []
E03 [] ['waterfall/cluster-spec']
E04 True True ['crawl/engine', 'similarity/admission', 'wiring/similarity']
E05 ['similarity/runner'] [] ['web/main']
E06 []
E07 ['similarity/round-test'] [] []
E08 ['waterfall/dpy-filter-test', 'waterfall/filter']
E09 ['web/dpy-confirm#createDpyConfirm', 'web/dpy-confirm-dialog#default', 'web/card-context-menu#default'] ['web/dpy-confirm-dialog#default', 'web/card-context-menu#default'] ['dpy/routes']
E10 ['dpy/mark-test'] []
E11 ['similarity/round-test', 'waterfall/cluster-spec', 'web/main', 'web/waterfall-page'] ['web/waterfall-page'] False
E12 ['waterfall/foundation'] ['waterfall/dpy-filter-test', 'waterfall/order']
E13 [] []
E14 [] True
E15 ['web/similarity-session#createSimilaritySession', 'web/similarity-session#subscribeWaterfallEvents', 'web/dpy-confirm#createDpyConfirm', 'web/dpy-confirm-dialog#default', 'web/card-context-menu#default'] []
E16 18 0 0
E17 ['dpy/routes'] ['waterfall/dpy-spec']
E18 ['str'] ['changeReason', 'dependsOn', 'exports', 'id', 'kind', 'notes', 'path', 'problem', 'seqs', 'sourceRef'] ['CONSTANTS', 'metricsOfPair', 'decideDirect', 'decideAligned', 'alignedHitOf', 'comparePair']
E19 [] [] [] []
E20 ['wiring/main'] ['wiring/main'] ['waterfall/dpy-spec', 'web/dpy-confirm'] ['web/similarity-session']
```

E13 的两个空数组只指本轮契约。当前工程的 `src/server/crawl/engine.js:168–174` 已调用同名门接口。候选把任务收尾改列为 `crawl/task-steps#afterTask`，该模块没有声明两条对新门接口的边，也没有说明原收尾保留。反例针对 M5 的迁接声明。另用只读命令定位现有接缝。

```powershell
rg -n 'gates\.(markScanComplete|applySimilarity)' src/server/crawl/engine.js
```

```text
170:      stage('save', () => gates.markScanComplete(task.round_id));
173:      stage('save', () => gates.applySimilarity(round.id));
```

源句来自 `_intake/extracted/R275_D018/02_现行规则原件_已修正/` 内 `G_CURRENT_EFFECTIVE_CLEAN.json`（124/125）、`GM_F06.json`（675–689）、`GM_F10.json`（751–761）、`GENERAL_LOCKED.json`（1041）和 `DOMAIN_LOCKED.json`（1068）。按 30 个原件 ID 取 `rule`，依清单段／句逐项与文本核对。58 条相等。源哈希以 `seq + NUL + "rule:" + 完整 rule + U+0002` 按序输入。正文哈希使用 58 个实际句以 NUL 连接。分别得到 `d6020fdfcb27db1ad35861798cec5396b8808af644da62136afb6a8c3ca5cf8f`、`f4d1768164b4e888495857c88e5dbc170f0f8f94c702b689d0bfdb58e926ae94`。依派单的文件名排序复算目录 SHA，使用 NUL 分隔文件名和内容。9 个文件的指纹与一审凭证首行及本轮指纹逐字一致。省略分隔符的裸拼接另得 `109baef45ff2e462059a72026e93ec0f052b17430c055b39a40f6efae98f6e73`。

### r2 三条独立复核

| 旧阻断 | r3 判 | 实测依据 |
|---|---|---|
| R2-B01 | 声明缺项闭合 | E01。similarity.json:372–389 有 artist-scope-test，seqs=[675]，依赖 cluster、pairing、executor、repository、waterfall 五个入口。C01 的文件实证以及 675-01 的生产作用域分别还有 B01/B02。 |
| R2-B02 | 前端生产装配三条缺边闭合 | E09。web.json:151–197 的页面读确认工厂、确认对话框和卡片菜单，确认工厂也消费对应组件及 markDpy。后端路由能构造计算器。启动 resume 和账号供货有独立缺口，见 B08/B10。 |
| R2-B03 | `alignedHitOf` 零声明读者闭合 | E02。similarity.json:264–282 的 comparator-test 引用 alignedHitOf。保持原算法的向量／覆盖度证据另见 B03。 |

### C04 共灭性逐模块判定

导出与变更理由逐字取自候选。用例模块以可观测断言为输出，迁移模块以表或列为输出，入口模块以内含装配和副作用为输出。


#### crawl

| 模块／行 | exports | changeReason／seqs | 判 | 撤掉该问题时的输出 |
|---|---|---|---|---|
| crawl/engine · crawl.json:5 | `createEngine, executeTask, runTasks` | GM-300/303/325 抓取执行循环的相似接缝 · `[683, 686]` | 通过 | 撤掉抓取任务执行，工厂、单任务执行和队列执行均失效。封面、相似接缝是该任务内的执行阶段。 |
| crawl/task-steps · crawl.json:33 | `processRecord, afterTask` | GM-325 部分发布推进与扫描取尽事实 · `[]` | 通过 | 撤掉任务处理流水线，逐记录输出与任务扫描取尽后的结尾输出都失效。结尾把事实交给门，不另算发布规则。 |
| crawl/drain · crawl.json:51 | `requestDrain` | GM-303/325 唯一 drain 编排与退避重入 · `[686, 755]` | 通过 | 撤掉串行排空，requestDrain 与其串行门、链内唤醒和重入计时一起失效。 |
| crawl/rescan-execution · crawl.json:71 | `promoteFailedRescan, claimNextRescan, executeRescanEntry` | GM-325 重扫执行与执行轮关联 · `[755]` | 通过 | 撤掉可执行的重扫项，失败重入、认领和将实际任务轮登记到该项一起失效。 |
| crawl/scheduler · crawl.json:95 | `createScheduler, stage, complete, failRetryable, ensureTask, claimNext, atBoundary, countClaimableIncrementalTasks, isClaimable` | GM-325/326 认领守卫与执行轮关联 · `[]` | 通过 | 撤掉抓取调度，工厂、任务入队／认领／边界、成功失败回收及可认领查询均失效；ensureTask 调同一持久入口。 |
| crawl/gates-release · crawl.json:119 | `createGates, submitCandidate, advancePartialRelease, partialReleaseEligible, markScanComplete, applySimilarity` | GM-324/325/326 部分发布推进与唯一入流 · `[683]` | 通过 | 撤掉候选发布门，工厂、候选提交、扫描与相似事实进入门、部分推进与资格查询均失效。生产供货缺边另判。 |
| crawl/gates-recovery · crawl.json:148 | `recoverPartialRelease` | GM-325 启动恢复推进 · `[683]` | 通过 | 撤掉待发布组的启动恢复，recoverPartialRelease 随之失效；依赖同文件发布资格，只有一份资格判定。 |
| crawl/repository · crawl.json:168 | `createCrawlRepository, latestTaskRoundForArtist, roundHasUnsettledTasksForArtist, countPendingWorksForArtist, hasUnsettledRescanForArtistRound, hasUnfinishedRescanScanForArtistRound, markScanExhausted, listWorksByState, listRoundsByStatus, listPublishedPages, listPendingWorks, claimNextRescan, rescanRoundsOf, enqueueRescan, ensureTask, promoteFailedRescan` | GM-325/326 画师维度只读查询与重扫事实 · `[683, 687, 755]` | 不通过 | 撤掉重扫队列执行，enqueueRescan、claimNextRescan、promoteFailedRescan、rescanRoundsOf 失效；普通抓取仍需 ensureTask、进度、已发布和待发布查询。两套读写职责从调用方即可分别观察。 |
| crawl/routes · crawl.json:201 | `createCrawlRoutes` | GM-325 重扫提交后 kick · `[755]` | 通过 | 撤掉重扫队列的 HTTP 提交，改动所承载的路由工厂输出及提交后的 kick 同时失效。 |
| crawl/queue · crawl.json:220 | `createRescanQueue, submit, recover` | GM-325 重扫队列提交与恢复 · `[755]` | 通过 | 撤掉重扫队列，队列工厂、提交合并及恢复排队输出均失效。 |
| crawl/port-observation-repository · crawl.json:240 | `createPortObservationRepository` | GM-325 抓取仓库按功能边界拆分 · `[]` | 通过 | 撤掉端口观测，观测仓库的构造与读写一起失效。其生产装配消费见 C09。 |
| crawl/rescan-partial-release-test · crawl.json:254 | `[]` | GM-325 部分发布与扫描取尽 · `[755]` | 通过 | 撤掉重扫部分发布，扫描取尽、合格先发与余项继续重试的契约断言一起失效。 |

#### db

| 模块／行 | exports | changeReason／seqs | 判 | 撤掉该问题时的输出 |
|---|---|---|---|---|
| db/similarity-migration · db.json:5 | `similarity_round, similarity_round_page, similarity_pair, similarity_cluster, similarity_cluster_member` | GM-304/319 轮次完成事实与簇结构 · `[687]` | 通过 | 撤掉相似持久模型，轮、成员页、配对、簇与簇成员表一并失效；它们给同一轮状态版本提供存储。 |
| db/dpy-migration · db.json:25 | `dpy_marker, dpy_computation, dpy_target, dpy_account_result` | GM-122/184 DPY 标记与计算进度结构 · `[758, 760]` | 通过 | 撤掉 DPY 标记计算的持久模型，最终 marker、计算批次、目标及账号结果表一并失效；边界和目标在同一提交内。 |
| db/rescan-origin-migration · db.json:45 | `rescan_queue.origin_round_id, rescan_execution_round` | GM-325 重扫提交轮与执行轮关联 · `[755]` | 通过 | 撤掉重扫与抓取轮的关联，队列提交轮列和实际执行轮表都失效。 |

#### dpy

| 模块／行 | exports | changeReason／seqs | 判 | 撤掉该问题时的输出 |
|---|---|---|---|---|
| dpy/marker · dpy.json:5 | `targetKey, boundaryOf, seenStateOf, shouldApplyComputation, allAccountsSucceeded` | GM-013/123/185 DPY 纯函数边界与门槛 · `[751, 759, 761]` | 不通过 | 撤掉多账号是否成功或决定覆盖仲裁，allAccountsSucceeded、shouldApplyComputation 各自失效，读侧仍需 seenStateOf，目标键／边界计算也仍需。seq 751 与 759/761 分属读侧判定与写侧提交门。 |
| dpy/computation · dpy.json:27 | `createDpyComputation, mark, resume` | GM-040/045/122/123/185 DPY 确认后的计算编排 · `[752, 753, 758, 759, 761]` | 通过 | 撤掉确认后的目标计算，工厂、mark、resume 及相应逐账号记录／逐目标结算一起失效。开始与恢复属于同一计算生命周期。 |
| dpy/repository · dpy.json:61 | `createDpyRepository, startComputation, getComputation, listRecoverable, recordAccountResult, latestDecisionOf, arbitrate, settleTarget, listMarkers` | GM-092/123/184/185 DPY 持久化与唯一仲裁 · `[752, 753, 755, 759, 761]` | 通过 | 撤掉最新标记的持久化，目标创建／查询／进度／最新决定、仲裁及 settle 与已提交标记读面均失效。计算结算和边界持久化在同事务中。 |
| dpy/routes · dpy.json:92 | `createDpyRoutes` | GM-040/046/121 DPY 端点与成功返回 · `[752, 753, 754, 757]` | 通过 | 撤掉 DPY 标记 HTTP 操作，构造、确认门槛和提交结果响应一并失效。 |
| dpy/marker-test · dpy.json:114 | `[]` | GM-013/123/185 DPY 纯函数断言 · `[751, 759, 761]` | 不通过 | 撤掉已看投影后，仍需测试决定先后和全账号结算，反向也一样。该表显式覆盖三种决策，输出随被测 dpy/marker 呈分离。 |
| dpy/mark-test · dpy.json:136 | `[]` | GM-040/045/122/123/185 DPY 全链断言 · `[752, 753, 754, 758, 759, 761, 760]` | 通过 | 撤掉从确认到标记结算的持久工作流，真库里的展开、单目标成败、重试、恢复和同平台共用边界断言一并失效。 |

#### platform

| 模块／行 | exports | changeReason／seqs | 判 | 撤掉该问题时的输出 |
|---|---|---|---|---|
| platform/artist-panel-stream · platform.json:5 | `createEventStream, PANEL_CHANGED, REVIEW_CHANGED, CRAWL_CHANGED, WATERFALL_CHANGED` | GM-320 相似完成事件类 · `[689]` | 通过 | 共享 SSE 传输是该模块职责。撤掉传输，工厂和 PANEL/REVIEW/CRAWL/WATERFALL 四个协议事件出口一起失效；各业务事实仍归产生方。 |


#### similarity

| 模块／行 | exports | changeReason／seqs | 判 | 撤掉该问题时的输出 |
|---|---|---|---|---|
| similarity/cluster · similarity.json:5 | `clusterKey, buildClusters, clusterTime, orderWithClusters, orderChanged` | GM-015/031/032/033/034/070/136/319 簇构建与重排 · `[675, 676, 677, 678, 679, 688]` | 不通过 | 删除瀑布流的簇顺序投影后，clusterTime、orderWithClusters、orderChanged 不再需要；GM-301 的直播组发现仍需 clusterKey 和 buildClusters。参与变序的三个输出与产生在线分组的两个输出有独立消费者。 |
| similarity/pairing · similarity.json:30 | `normalizePair, necessaryPairs, planPairs` | GM-015/302 同画师页级配对与跨轮复用 · `[685, 675]` | 通过 | 撤掉页级配对身份与计划，标准化配对、必要配对和跨轮计划都失效；跨轮复用仍在生成同一计划。 |
| similarity/cover-state · similarity.json:49 | `createCoverStateReader, coverStatesOfPair, coverStatesOf` | GM-325 形态 2 条件②现态证据 · `[683]` | 通过 | 撤掉封面现态投影，工厂、按页对和按作品的两种读取一并失效。 |
| similarity/executor · similarity.json:69 | `createPairExecutor, ensure, subscribePairCompleted` | GM-085/300/301 逐对执行、复用与落账 · `[683, 684, 675]` | 通过 | 撤掉确定执行一次页对比较，执行器工厂、ensure、配对完成订阅，以及配对结果／失败写入一起失效。 |
| similarity/comparator · similarity.json:96 | `CONSTANTS, metricsOfPair, decideDirect, decideAligned, alignedHitOf, comparePair` | GM-085 比较算法阶段、常量与判定顺序 · `[681]` | 通过 | 撤掉给定页对的比较算法，固定常量、度量变换、两个门、对齐判据和合成比较均失效。 |
| similarity/repository · similarity.json:117 | `createSimilarityRepository, startRound, ensureRoundPages, getRoundById, getLatestRound, getLatestCompletedRound, listCompletedRoundsAfter, listRoundPages, listPairFacts, listClusters, listLiveClusters, listCompletedPairFacts, getCompletedPairFact, listPairFailures, savePairFact, recordPairFailure, saveCluster, completeRound` | GM-015/031/300/301/302/304/319/320 轮次与页对持久事实 · `[676, 683, 684, 685, 687, 688, 1041]` | 不通过 | 撤掉用轮次管理、发布簇及完成序，startRound 到 listRoundPages 的轮状态读写、listClusters/listLiveClusters/saveCluster/completeRound 失效；GM-302 的独立老对查询与逐对成功／失败写入仍供 executor 使用。 |
| similarity/runner · similarity.json:158 | `createSimilarityRunner, startForSelection, resume, runPending` | GM-300/301/302/303/304/319/320 轮次编排与完成判据 · `[683, 684, 686, 687, 688, 689, 1041]` | 通过 | 撤掉相似轮执行生命周期，工厂、按勾选建轮、进程恢复、处理待配对与轮完成输出都失效。预热、扩展和结算均为相似轮执行的步骤。 |
| similarity/admission · similarity.json:204 | `createSimilarityAdmission, warmAdmitted, similarity` | GM-300 发布前相似接缝与已准入预热 · `[683]` | 通过 | 撤掉按准入范围执行相似准备，工厂、首屏预热与发布前相似结果一起失效。两个入口均消费同一必要配对与执行器。 |
| similarity/cluster-test · similarity.json:227 | `[]` | GM-070 簇负向缺席与纯函数断言 · `[680]` | 不通过 | 删除簇的排序与定位后，变序及放置断言消失，GM-070 的自动构簇与禁止手工工具的断言仍需。测试的多个输出不一起失效。 |
| similarity/pairing-test · similarity.json:246 | `[]` | GM-302 配对清单与跨轮复用 · `[685]` | 通过 | 撤掉配对计划，标准化、必要清单、新对生成与已完成对复用的断言一起失效。 |
| similarity/comparator-test · similarity.json:264 | `[]` | GM-085 比较器规则层等价判据 · `[681]` | 通过 | 撤掉比较器，直接与对齐门、实际度量、整体判定及无用户阈值的断言都失效。 |
| similarity/comparator-vectors · similarity.json:284 | `[]` | GM-085 固定向量与规格推导期望 · `[681]` | 通过 | 撤掉固定比较器回归基准，合格／不合格期望与各门向量一起失效；是否有消费另判。 |
| similarity/comparator-fixtures · similarity.json:298 | `[]` | GM-085 补充回归样例 · `[681]` | 通过 | 撤掉比较器补充回归样例，其样例与摘要两个数据输出均失效。 |
| similarity/comparator-constants-test · similarity.json:312 | `[]` | GM-085 常量口径等价 · `[681]` | 通过 | 撤掉该算法的常量等价检查，逐键相等断言全部失效。 |
| similarity/round-test · similarity.json:328 | `[]` | GM-300/301/302/303/304/319/320 轮次链断言 · `[683, 684, 685, 686, 687, 688, 689]` | 通过 | 撤掉从创建到完成的相似轮链，真库的配对、恢复、阶段与轮完成断言一起失效。资源让位在同一条轮执行用例链中验证。 |
| similarity/admission-test · similarity.json:355 | `[]` | GM-300 发布前相似接缝 · `[683]` | 通过 | 撤掉相似准备的准入链，已准入预热与发布前必要配对断言同时失效。 |
| similarity/artist-scope-test · similarity.json:372 | `[]` | GM-015 同画师约束同源 · `[675]` | 通过 | 撤掉同画师范围约束，跨画师不并簇、不计划、不比较、不复用对以及卡片取集隔离的断言一起失效。 |


#### waterfall

| 模块／行 | exports | changeReason／seqs | 判 | 撤掉该问题时的输出 |
|---|---|---|---|---|
| waterfall/routes · waterfall.json:5 | `createWaterfallRoutes` | GM-092/300 相似只读入口与手动刷新 · `[683, 755]` | 不通过 | createWaterfallRoutes 返回相似轮次 GET 与手动刷新处理器。删除相似轮查询及首屏启动后，GM-092 的手动刷新补扫仍需相同模块的另一组输出。 |
| waterfall/foundation · waterfall.json:29 | `createWaterfallFoundation` | GM-031/319 瀑布流基础投影 · `[676, 688]` | 通过 | 撤掉基础视图投影，工厂装配的卡片仓库、DPY 读注入和全序对象一起失效；它们是同一基础投影的组成部分。 |
| waterfall/order · waterfall.json:50 | `createWaterfallOrder, orderKeys` | GM-031/319 瀑布流可见全序唯一实现 · `[676, 688]` | 通过 | 撤掉可见全序，创建器与 orderKeys 一起失效，簇块和显示过滤只作为投影输入。 |
| waterfall/domain · waterfall.json:75 | `createWaterfallDomain` | GM-031 瀑布流域视图装配 · `[]` | 通过 | 撤掉瀑布流域视图装配，领域工厂的组装结果一起失效。 |
| waterfall/view · waterfall.json:91 | `createWaterfallView` | GM-031/032/033 可见全序装配与展开 · `[676, 677, 678]` | 通过 | 撤掉对外瀑布流视图载荷，工厂所交付的可见顺序、成员展开和完成轮取值一起失效。 |
| waterfall/filter · waterfall.json:114 | `applyBlacklist, excludeDownloaded, onlyUndownloaded, downloadFilterOf, applyDownloadFilter, boundaryBreak, applyBoundary` | GM-013/092/093 DPY 边界与补回突破筛选 · `[751, 755, 756]` | 不通过 | 撤掉下载／DPY 联合筛选与补回例外，excludeDownloaded、onlyUndownloaded、downloadFilterOf、applyDownloadFilter、boundaryBreak、applyBoundary 失效；按黑名单过滤 applyBlacklist 仍适用。 |
| waterfall/repository · waterfall.json:142 | `createWaterfallRepository, artistOf, cardsOf, pagesOf, postedAtOf, postedAtOfSource, admittedPagesOf, recoveryOf` | GM-031/092/093 页日期与准入读面 · `[678, 683, 751, 755, 756]` | 不通过 | 撤掉瀑布流已发布卡片投影，cardsOf 与其发布读面可去，准入前相似仍需 artistOf、admittedPagesOf，DPY 仍需 pagesOf 及来源日期，供给对象与变更原因可独立。 |
| waterfall/similarity-model-test · waterfall.json:173 | `[]` | GM-319/320 游标与范围纯函数 · `[689]` | 不通过 | 撤掉完成游标推进和画师过滤，URL 路径／查询参数的断言依然必要。测试输出随 API 路由与会话状态独立变化。 |
| waterfall/dpy-model-test · waterfall.json:193 | `[]` | GM-040 锚点推导 · `[752]` | 通过 | 撤掉 DPY 卡片锚点，dpyAnchor 的有无和身份映射断言一起失效。 |
| waterfall/cluster-order-test · waterfall.json:209 | `[]` | GM-031/033/034 视图簇排序 · `[676, 678, 679]` | 通过 | 撤掉真实视图簇排序，页级块、合格新页定位与在运行中新轮不挪旧序的断言一起失效。 |
| waterfall/dpy-filter-test · waterfall.json:230 | `[]` | GM-013/092/093 边界筛选与补回突破 · `[751, 755, 756]` | 通过 | 撤掉 DPY 判定在视图上的例外，边界、下载过滤交互及合格补回的真库输出一起失效。 |
| waterfall/cluster-spec · waterfall.json:251 | `[]` | GM-032/136/319/320/RUN-02 簇界面与完成消费 · `[682, 688, 689, 1068, 677, 1041]` | 不通过 | 撤掉完成事件消费、通知与回顶，首屏默认展开与无组标断言仍要长期执行。后半用例可在没有可见簇卡片的完成通知场景独立构造。 |
| waterfall/dpy-spec · waterfall.json:274 | `[]` | GM-040/045/046 DPY 右键与确认 · `[752, 753, 754, 757]` | 通过 | 撤掉用户的右键 DPY 提交，菜单、确认、锚点请求、失败结果及保持当前卡片的端到端断言一起失效。 |
| waterfall/admission-spec · waterfall.json:296 | `[]` | GM-300/324 DOM 可见区域与准入门槛 · `[683]` | 通过 | 撤掉已准入作品的可见渲染链，合法候选才入 DOM 与视口内才创建节点是同一可见性链的两个观察点。 |

#### web

| 模块／行 | exports | changeReason／seqs | 判 | 撤掉该问题时的输出 |
|---|---|---|---|---|
| web/main · web.json:5 | `bootstrap` | GM-319/320 应用会话与事件分发 · `[689]` | 通过 | 撤掉应用启动装配，bootstrap 内的应用会话创建和分发入口同时失效。是否应进 exports 另见 C09。 |
| web/similarity-session · web.json:24 | `createSimilaritySession, publishWaterfallEvent, subscribeWaterfallEvents` | GM-319/320/301/G14/RUN-02 完成消费与待重放 · `[688, 689, 1041, 1068]` | 通过 | 以完成事件消费为问题，撤掉后创建会话、发布与订阅的路由、待办／游标、通知和刷新输出均失效。登记的核实后接口与页面实际接线不一致，另见 C06/C10。 |
| web/waterfall-api · web.json:52 | `fetchSimilarityRound, fetchCompletedRoundsSince, markDpy` | GM-320/040 前端只读请求与标记提交 · `[689, 752]` | 不通过 | 撤掉相似轮次补取，fetchSimilarityRound 与 fetchCompletedRoundsSince 失效，markDpy 的 POST 仍需独立服务用户。共用一次本地 HTTP 传输未让这些操作共灭。 |
| web/similarity-model · web.json:74 | `similarityRoundUrl, similarityRoundsUrl, similarityCursorKey, readSimilarityCursor, writeSimilarityCursor, isInScope` | GM-319/320 游标与画师范围纯函数 · `[688, 689, 1068]` | 不通过 | 撤掉会话游标／选中范围，similarityCursorKey、readSimilarityCursor、writeSimilarityCursor、isInScope 失效，API 客户端仍需两个轮次 URL 构造器。 |
| web/dpy-model · web.json:97 | `dpyAnchor` | GM-040 卡片锚点纯函数 · `[752]` | 通过 | 撤掉卡片 DPY 目标推导，dpyAnchor 及其作品身份输出一起失效。 |
| web/dpy-confirm-dialog · web.json:113 | `default` | GM-040/045/046 DPY 确认与失败集合重试 · `[752, 753, 754]` | 通过 | 撤掉用户确认标记工作流，确认对话框的明确确认、逐目标结果和失败重试呈现一起失效。 |
| web/card-context-menu · web.json:133 | `default` | GM-040 右键 DPY 入口 · `[752]` | 通过 | 撤掉右键菜单，default 所呈现的命令入口与对外动作一起失效。组件接该命令无需承担标记结算。 |
| web/waterfall-page · web.json:151 | `default` | GM-032/319/320/RUN-02 展开与完成刷新 · `[677, 688, 689, 1068]` | 通过 | 撤掉页面入口，default 的卡片及菜单视图、页面刷新与观看定位都会失效；DPY 结算和相似比较留在域内。应用级会话工厂的所有权另判。 |
| web/dpy-confirm · web.json:176 | `createDpyConfirm` | GM-040/045/046 DPY 确认装配 · `[752, 753, 754]` | 通过 | 撤掉 DPY 交互控制，工厂协调的锚、确认、提交及结果传递一起失效。组件是否由此工厂还是页面装配另见 C10。 |

#### wiring

| 模块／行 | exports | changeReason／seqs | 判 | 撤掉该问题时的输出 |
|---|---|---|---|---|
| wiring/http-routes · wiring.json:5 | `createRoutes` | GM-040/092 HTTP 路由装配 · `[752, 755]` | 通过 | 撤掉服务路由注册层，createRoutes 与其加入的 GET／POST 注册输出一起失效；各业务路由由各域实现。 |
| wiring/main · wiring.json:25 | `entrypoint` | GM-300/325 组合根单向装配与启动恢复 · `[683]` | 通过 | 撤掉服务进程入口，进程装配、启动与绑定 HTTP 一起失效；各域函数仍由工厂提供。entrypoint 的公开面记法另见 C09。 |
| wiring/crawl · wiring.json:49 | `createCrawlFoundation, createCrawlEngine` | GM-300/325 抓取域两阶段装配 · `[683, 755]` | 通过 | 撤掉抓取域装配，基础工厂和执行引擎工厂一起失效。两个阶段是为同一抓取域分期开出依赖。 |
| wiring/similarity · wiring.json:75 | `createDpyFoundation, createSimilarityDomain` | GM-300/319/320 相似域装配与唯一订阅 · `[683, 688, 689]` | 不通过 | 撤掉相似域，比较器／执行器／相似轮工厂与两个事件订阅会失效；createDpyFoundation 仍须给不依赖相似度的 DPY 标记／筛选供货。生产根确实独立消费两工厂，见 S-01。 |
| wiring/http · wiring.json:103 | `createHttp` | GM-040/092 HTTP 装配 · `[]` | 通过 | 撤掉 HTTP 服务构造，createHttp 装的处理器与路由表一起失效。 |

## §2 逐句义务表

| 项号 | seq | 原件 | 段/句 | 类型 | 原文（逐字） | 判 | 代码位置 | 实跑断言 |
|---|---|---|---|---|---|---|---|---|
| 124-01 | 124 | G-CAND-131 | rule/1 | 说明／背景 | 旧版外壳及其专属代码、历史说明不进入当前核心交接； | 非义务 | index.json:4–7。G_CURRENT_EFFECTIVE_CLEAN.json:801–805 | G-CAND-131 管原项目核心交接，R275 独立实现无该交接入口。 |
| 124-02 | 124 | G-CAND-131 | rule/2 | 义务候选 | 保留所有已确认非旧版功能。 | 非义务 | index.json:4–7。G_CURRENT_EFFECTIVE_CLEAN.json:801–805 | 保留非旧版功能是原交接对象义务。新工程行为按各现行功能规则审核。 |
| 124-03 | 124 | G-CAND-131 | rule/3 | 义务候选 | 原始工程不在需求访谈阶段修改。 | 非义务 | index.json:4–7。G_CURRENT_EFFECTIVE_CLEAN.json:801–805 | 适用时点为原工程需求访谈阶段，当前对象是独立工程契约。 |
| 125-01 | 125 | G-CAND-132 | rule/1 | 义务候选 | 仅V5专属文件不交接，原项目其他真实源码（两份RAR所含非V5文件及原Yande.re JS）完整按原字节交接。 | 非义务 | index.json:4–7。G_CURRENT_EFFECTIVE_CLEAN.json:807–811 | 两份原项目 RAR 的原字节移交属于原交接范围。 |
| 125-02 | 125 | G-CAND-132 | rule/2 | 说明／背景 | 简化的是阅读入口，不删真实项目文件； | 非义务 | index.json:4–7。G_CURRENT_EFFECTIVE_CLEAN.json:807–811 | 说的是原工程交接材料的阅读入口与保全。 |
| 125-03 | 125 | G-CAND-132 | rule/3 | 义务候选 | 对非V5文件不得擅改其实现代码。 | 非义务 | index.json:4–7。G_CURRENT_EFFECTIVE_CLEAN.json:807–811 | 原非 V5 源码保全约束不产生 M5 产品接口。 |
| 125-04 | 125 | G-CAND-132 | rule/4 | 义务候选 | 删除V5依赖后的运行与功能完整性须另作实施验收。 | 非义务 | index.json:4–7。G_CURRENT_EFFECTIVE_CLEAN.json:807–811 | 原工程移除 V5 依赖后的验收不适用于独立新工程。 |
| 675-01 | 675 | GM-015 | rule/1 | 义务候选 | 相似度比较仅在同一画师的图片集合内进行，不跨画师比较。 | partial | similarity.json:5–45、69–92、117–154、372–389 | 反例 E01。给已准入画师 A 的 p、B 的 q 直接走由表公开的 ensure，执行器没有同画师身份供货边或输入签名。测试模块已声明，生产边界仍有空缺。 |
| 676-01 | 676 | GM-031 | rule/1 | 说明／背景 | 相似簇聚合在排序上优先于同一PID多页连续规则。 | in | similarity.json:5–27。waterfall.json:50–71、91–110、209–227 | 将相似簇 A1/B1 与同 PID 的 A2 交错输入，契约将簇作为块送入唯一全序，簇排序优先。用例声明 cluster-order.test.js。 |
| 677-01 | 677 | GM-032 | rule/1 | 义务候选 | 相似簇在瀑布流中默认展开，不必额外点击展开。 | in | waterfall.json:91–110、251–271。web.json:151–171 | 首屏给双成员簇，view 发已展开卡片、页面直接渲染。契约有默认展开落点和 cluster.spec.js 用例声明。 |
| 678-01 | 678 | GM-033 | rule/1 | 说明／背景 | 相似簇在瀑布流按符合条件的新图对应的时间定位，不让旧图时间把整个簇拖到错误位置。 | in | similarity.json:5–27。waterfall.json:91–110、142–170、209–227 | 给簇一个旧页和一个合格新页，另给居中的普通页。clusterTime 与 published 日期读面负责按合格新页落位，cluster-order.test.js 是用例声明。 |
| 679-01 | 679 | GM-034 | rule/1 | 说明／背景 | 多个符合条件的新图关联同一个相似簇时，以最新的合格新图作为该簇定位基准。 | in | similarity.json:5–27。waterfall.json:209–227 | 同簇合格新页 N1、N2，夹一个不合格但更晚的页，取 N2。clusterTime 与 GM-034 排序用例对得上。 |
| 680-01 | 680 | GM-070 | rule/1 | 义务候选 | 相似簇无需额外提供手工拆簇、合簇等修正工具，遵循现有自动检索结果。 | in | similarity.json:5–27、227–244。web.json:133–171 | 自动构簇有导出，完整候选没有手工拆簇或合簇入口。cluster.test.js 分配了负向缺席。 |
| 681-01 | 681 | GM-085 | rule/1 | 说明／背景 | 同一画师内的相似度判断沿用现有综合质量、覆盖等算法，不额外加入用户阈值设置。 | partial | similarity.json:96–114、264–326 | 反例 E02。固定阈值比较器与无用户阈值入口有落点。用例无向量输入边，照声明可通过手造度量样例却跳掉实际封面覆盖度，不能证明沿用原算法。 |
| 682-01 | 682 | GM-136 | rule/1 | 义务候选 | 相似簇默认展开，不再额外加组别标记等冗余UI。 | partial | waterfall.json:251–271。web.json:151–171 | 反例 E03。默认展开已在 677 的页面／视图链上。682 仅标在测试模块，生产页的导出归属没有承担禁止组别标记的一段。 |
| 683-01 | 683 | GM-300 | rule/1 | 义务候选 | 进入大画师瀑布流后可立即启动已准入图片的封面网络获取和相似度检索，无需滚动或手动“加载更多”才启动； | partial | waterfall.json:5–26。similarity.json:158–224。crawl.json:5–30。wiring.json:75–100 | 反例 E04。首屏启动与预热已有边，B06 未供货时抓取阶段跳过且 admission 不构造。大画师首次进入后静置，不能据此保证两项立即启动。 |
| 683-02 | 683 | GM-300 | rule/2 | 义务候选 | 前端DOM仍按GM-197可见区域渲染，不跳过作品准入及GM-324发布门槛。 | partial | crawl.json:119–164。waterfall.json:296–311。web.json:151–171 | 反例 E13。契约有准入发布模块和可见 DOM 用例，但扫描完成、相似通过到门的两个接口无宣告消费者，DOM 用例不能代替真实发布接线。 |
| 684-01 | 684 | GM-301 | rule/1 | 说明／背景 | 发现一组就实时更新； | partial | similarity.json:69–92、117–154、158–201。index.json:58–63。platform.json:5–22 | 反例 E05。第一组可触发库内增量投影。向已打开选中画师的客户端发布该进展的生产者边和事件区分缺失。 |
| 684-02 | 684 | GM-301 | rule/2 | 说明／背景 | 全部完成后提示‘当前勾选画师相似度检索完成’ | partial | similarity.json:158–201。web.json:25–50 | 反例 E14。整轮完成事实进入消费层有落点，明确把通知渲染交给 @B08，当前契约不能交付原句的用户可见通知。 |
| 685-01 | 685 | GM-302 | rule/1 | 说明／背景 | 复用已完成旧旧配对； | in | similarity.json:30–46、117–154、158–201、246–262 | 旧对 O1/O2 已有成功事实后加 N，planPairs 与 listCompletedPairFacts 承担跨轮复用，pairing.test.js 是用例声明。 |
| 685-02 | 685 | GM-302 | rule/2 | 义务候选 | 新图须与每张旧图逐一配对，新图之间也要互相配对 | in | similarity.json:30–46、158–201、246–262 | 输入 O1、O2、N1、N2，计划须列四个新旧对和一个新新对。planPairs／necessaryPairs 及配对用例可承载。 |
| 686-01 | 686 | GM-303 | rule/1 | 说明／背景 | 后台继续； | partial | crawl.json:5–30、51–68。similarity.json:158–201。index.json:65–70 | 反例 E04/E07。后台 drain 有落点，封面跳过与无启动恢复调用的候选允许关闭页面后待办停住。 |
| 686-02 | 686 | GM-303 | rule/2 | 义务候选 | 抓取数据后封面缓存与相似检索持续后台执行，前台加载/下载/排列/检索最高优先 | partial | crawl.json:5–30、51–68。similarity.json:158–201 | 反例 E06。抓取 atBoundary 有边，但无相似及封面与前台加载、下载、排列、检索共用的优先级消费者，后台长队列可先占用。 |
| 687-01 | 687 | GM-304 | rule/1 | 说明／背景 | 即使尚未重开画师瀑布流也自动后台继续； | partial | similarity.json:158–201。wiring.json:25–45、49–100。index.json:10–14 | 反例 E07。进程重启，A 有未完轮且从不打开瀑布流。resume 只有测试消费，启动承诺的生产调用边缺失。 |
| 687-02 | 687 | GM-304 | rule/2 | 说明／背景 | 复用已完成配对 | in | similarity.json:30–46、117–154、158–201。db.json:5–23 | R1 成功旧对在重启后作为 R2 的候选。配对计划读跨轮已完成事实，轮和配对持久表提供所需承载。启动连线单列 687-01。 |
| 688-01 | 688 | GM-319 | rule/1 | 义务候选 | 同一画师整轮相似度检索期间持续计算保存结果，但不因每组新相似关系即时移动已显示卡片； | in | similarity.json:69–92、158–201。waterfall.json:91–110、209–227 | 运行中配对写入可更新 live 簇，view 只依赖 getLatestCompletedRound／listClusters。给第二组中间结果，已显示排序仍使用上次完成轮。 |
| 688-02 | 688 | GM-319 | rule/2 | 义务候选 | 整轮真正完成时按相似簇和既定排序对整个画师瀑布流统一重排，明确不保持当前滚动/观看锚点； | partial | index.json:10–14、44–50。similarity.json:158–201。web.json:5–50、151–171 | 反例 E11。服务器统一全序比较与完成落点存在。登记的 applied 下发与页面声明的订阅接口未对上，应用入口和页面又各消费创建会话。打开页面后给同一完成轮，不能保证一次应用且去掉旧锚。 |
| 688-03 | 688 | GM-319 | rule/3 | 说明／背景 | 确实重排才提示已重排，通知规则见GM-320。 | partial | web.json:25–50。waterfall.json:251–271 | 反例 E14。实际顺序变化可进完成载荷，真实通知留给 @B08，尚缺只在真重排时显示已重排的交付边。 |
| 688-04 | 688 | GM-319 | rule/4 | 义务候选 | 新作的入流只能按GM-324/325发布门槛执行。 | partial | crawl.json:119–164。similarity.json:158–201。waterfall.json:296–311 | 反例 E13。新作有发布门候选，扫描完成和相似结果没有声明的生产消费边。部分成功不能借完成流程提前进入已发布集合。 |
| 689-01 | 689 | GM-320 | rule/1 | 说明／背景 | 相关相似度检索整轮真正结束时将完成状态与实际全流重排状态合并为唯一准确通知； | partial | index.json:10–14、44–50。web.json:25–50。platform.json:5–22 | 反例 E05/E14。持久事实成对保留完成与重排，唯一用户通知的生产发出／渲染链未闭合。 |
| 689-02 | 689 | GM-320 | rule/2 | 义务候选 | 确实重排则提示检索完成且已重排，没有重排则只提示完成。 | partial | web.json:25–50。waterfall.json:251–271 | 反例 E14。给 reordered=false 与 true 两种完成载荷，当前只能核到事实载荷，没有承载两种通知显示的生产消费者。 |
| 689-03 | 689 | GM-320 | rule/3 | 说明／背景 | 不重复弹窗、不误报； | partial | index.json:44–50。web.json:5–50、151–171 | 反例 E11/E14。单个会话有 consumedRounds。应用和页面两处都读创建工厂，且没有右栏展示接缝，重复提醒反例仍可达。 |
| 689-04 | 689 | GM-320 | rule/4 | 说明／背景 | 部分成功先入流不代表整轮检索完成。 | in | index.json:10–14、16–21。crawl.json:119–164。similarity.json:158–201 | 先发布 A 中已成功项但仍有未终态页对或已冻结相关抓取轮未 settle，partial release 与 completeRound 是两条入口，完成门仍关。 |
| 751-01 | 751 | GM-013 | rule/1 | 说明／背景 | 新绑定平台历史作品的已看状态仍按DPY历史标记点及其人工更新逻辑处理，不自动替用户标记已看。 | in | dpy.json:5–24、61–89。waterfall.json:29–46、114–138 | 给新绑定平台历史页，是否已看交由 seenStateOf 连到筛选。唯一标记写者是 DPY 仓库，自动绑账号不在写者入口中。 |
| 752-01 | 752 | GM-040 | rule/1 | 说明／背景 | 在图片上使用右键操作明确设置DPY历史标记点； | in | web.json:97–197。wiring.json:5–22。dpy.json:92–110 | 从卡片右键发 DPY 锚，页面有菜单、确认和提交工厂三条消费边，API 与 HTTP 端点都可追到。R2-B02 的前端三条边已闭合。 |
| 752-02 | 752 | GM-040 | rule/2 | 说明／背景 | 所勾选画师分别计算对应边界，绝不凭滚动自动修改标记。 | partial | dpy.json:27–58、61–89。wiring.json:75–100。index.json:24–35 | 反例 E09/E10。存储只有最新显式请求的写者，滚动没有 DPY 写边。各选中画师的账号名单和账号边界计算只留外部注入说明且逐账号成功事实明确不交付。 |
| 753-01 | 753 | GM-045 | rule/1 | 义务候选 | 多个画师更新历史标记点时各自独立处理； | in | dpy.json:27–58、61–89、136–160。index.json:31–35 | 一次确认选 A/B，各 target 由计算器展开、仓库逐 target 仲裁和 settle，独立处理的落点与真库用例都已声明。 |
| 753-02 | 753 | GM-045 | rule/2 | 义务候选 | 成功者保留，失败者可重试，不全体回滚。 | in | dpy.json:61–89、136–160。web.json:113–130。index.json:31–35 | A 成功、B 失败时，逐 target 事务及失败集合重试保留 A。重试继承源 decision_seq，避免失败补做覆盖更新决定。 |
| 754-01 | 754 | GM-046 | rule/1 | 义务候选 | 更新画师DPY历史标记点前需用户确认，避免误操作； | in | dpy.json:92–110、136–160。web.json:113–130、176–197 | 取消对话框不发标记，确认后才 markDpy，HTTP 端点自身承担确认门槛。dpy.spec.js 与 mark.test.js 为前后端声明。 |
| 754-02 | 754 | GM-046 | rule/2 | 说明／背景 | 不额外构造撤销机制。 | in | dpy.json:61–110。index.json:24–35 | 确认后可发新决定或重试失败目标，完整契约无撤销写口或撤销态。 |
| 755-01 | 755 | GM-092 | rule/1 | 义务候选 | 此前抓取失败而后又抓到的作品可在重启/手动刷新后按后续补扫规则进入候选，不因原DPY边界简单漏掉。 | partial | waterfall.json:5–26、114–170。crawl.json:220–238。index.json:38–42、65–70 | 反例 E07/E08。手动刷新、recoveryOf 和边界突破有落点。恢复队列没有生产调用。失败作品重启后再次抓到却迟迟无候选时，只读查询和筛选无法补上游。 |
| 756-01 | 756 | GM-093 | rule/1 | 义务候选 | 合格的补回/漏抓新图可突破已下载或历史边界的特定筛选限制，但不得突破图片尺寸等硬性准入。 | in | waterfall.json:50–71、114–170、230–248 | 分别给合格已发布补回页与只在待处理集合的小尺寸页。filter 只放宽下载及 DPY 边界。可见全序的候选从 cardsOf／listPublishedPages 进来，recoveryOf 只供补回事实。 |
| 757-01 | 757 | GM-121 | rule/1 | 说明／背景 | 人工更新DPY标记后不即时强制过滤掉当前瀑布流已有图片。 | partial | dpy.json:92–110。waterfall.json:274–293。web.json:151–197 | 反例 E17。dpy/routes 的位置只能决定返回。测试声明有保持当前列表，但成功响应到页面在本次操作后保留当前列表的责任没有登记。 |
| 758-01 | 758 | GM-122 | rule/1 | 说明／背景 | 软件重启时能够恢复未完成的DPY历史标记计算。 | partial | dpy.json:27–58、136–160。db.json:25–44。wiring.json:25–100 | 反例 E10。真库可存 running target，resume 仅被测试模块引用。真实重启不会仅凭持久表触发该调用。 |
| 759-01 | 759 | GM-123 | rule/1 | 义务候选 | 前一个历史标记计算未结束时允许提出新的标记请求，需协调处理防止旧计算覆盖新决定。 | in | dpy.json:5–24、27–89、136–160。index.json:31–35 | R1 仍算时提交 R2，latestDecisionOf 与 arbitrate 读决定序，settleTarget 按最新一起结算。老计算和旧决定的重试不能覆盖 R2。 |
| 760-01 | 760 | GM-184 | rule/1 | 义务候选 | 同一画师同平台多个账号共用一套该画师该平台的DPY历史标记要求。 | in | db.json:25–44。dpy.json:61–89、136–160。index.json:24–35 | A 同平台 P 的 P1/P2 共用 A+P 的唯一持久边界，各账号结果只进计算证据，见 db/dpy-migration 的 760 归属。 |
| 761-01 | 761 | GM-185 | rule/1 | 义务候选 | 只有该画师同平台所有已绑定账号都满足成功条件，才算完成该平台DPY历史标记更新。 | partial | dpy.json:5–24、27–58、61–89。index.json:31–35 | 反例 E10。全账号成功的纯函数和持久门槛有着落，但账号全集与逐账号成功事实明确本批不交付。漏掉一个失败的绑定账号时仍可被误判成功。 |
| 1041-01 | 1041 | G14 | rule/1 | 说明／背景 | 同一画师一轮相似度检索全部完成后，按Q319最终Locked规则统一更新该画师瀑布流全体卡片顺序，不保护当前正在浏览的图片或滚动位置。 | partial | similarity.json:158–201。web.json:25–50、151–171。index.json:44–50 | 反例 E11。完成时全序有计算责任，服务端完成通知至页面的已应用事件接口和唯一去锚调用没有闭合。 |
| 1041-02 | 1041 | G14 | rule/2 | 义务候选 | 通知内容沿用既有提醒需求，展示位置按最新A01右侧固定通知栏执行，将Q301的检索完成通知与Q319的重排通知合并为一次：若本轮确实导致作品顺序发生变化，则只提示一次“相似度检索完成，瀑布流顺序已重排”； | partial | web.json:25–50。waterfall.json:251–271 | 反例 E14。reordered 可进事实载荷，B08 未交付文字或 A01 固定右栏显示，无法保证发生变序时该句只出现一次。 |
| 1041-03 | 1041 | G14 | rule/3 | 义务候选 | 若没有发生作品顺序变化，则只提示“相似度检索完成”，不得误报已重排。 | partial | web.json:25–50。waterfall.json:251–271 | 反例 E14。不变序的完成事实已可表述。没有已接线消费者确保只显示“相似度检索完成”。 |
| 1041-04 | 1041 | G14 | rule/4 | 义务候选 | 不得连续弹出两次提醒，不得再弹出单独通知窗； | partial | web.json:5–50、151–171。index.json:44–50 | 反例 E11/E14。单实例消费可去重，页面与入口有两个工厂使用点，可各自产生一次提醒，且无固定右栏唯一出口。 |
| 1041-05 | 1041 | G14 | rule/5 | 义务候选 | 统一右侧栏是用户明确新要求。 | out | web.json:25–50。waterfall.json:251–271 | 反例 E14。此句重申用户锁定的显示位置。候选生产面未承载 A01 右侧固定通知栏。 |
| 1041-06 | 1041 | G14 | rule/6 | 说明／背景 | 检索进行期间的相似关系计算与保存不即时调整卡片位置； | in | similarity.json:69–92、117–154。waterfall.json:91–110 | 进行中的页对写入与 live 簇求值继续，视图只消费完成轮簇。中间关系不用于已显示卡片排序。 |
| 1041-07 | 1041 | G14 | rule/7 | 说明／背景 | Q314新作品及时加入瀑布流继续有效。 | partial | crawl.json:119–164。similarity.json:158–201。waterfall.json:296–311 | 反例 E13。Q314 的及时入流仍需完成必要条件并走发布门。扫描／相似推进没有消费边，合格新作可以等到全轮完成才误发。 |
| 1068-01 | 1068 | RUN-02 | rule/1 | 义务候选 | 仅相关整轮相似度真正结束后，统一全流重排且不保护观看/滚动位置； | partial | web.json:25–50、151–171。index.json:10–14、44–50 | 反例 E11。冻结相关轮与页对终态有落点。页面先收到原始事件时，候选无登记接口保证只在已核实完成后应用去锚更新。 |
| 1068-02 | 1068 | RUN-02 | rule/2 | 义务候选 | 若确实重排与检索完成合并为一条通知，否则仅完成通知； | partial | web.json:25–50。waterfall.json:251–271 | 反例 E14。已完成与是否变序可作为一个事实载荷，唯一通知内容和发布消费仍待 B08。 |
| 1068-03 | 1068 | RUN-02 | rule/3 | 说明／背景 | 普通非该事件后台更新仍保位； | partial | web.json:25–50、151–171。waterfall.json:251–271 | 反例 E15。页面管相似完成刷新，未声明普通后台更新保位的锚点入口或相应生产归属。普通后台更新复用回顶路径时没有契约边界防止位置丢失。 |
| 1068-04 | 1068 | RUN-02 | rule/4 | 义务候选 | 部分成功先发布不得宣称检索整轮完成。 | in | index.json:10–14、16–21。similarity.json:158–201。web.json:25–50 | 给少量已成功发布但仍有待算页对的轮，完成态门仍关。会话消费完成事实，部分发布自身不等于完成。 |

## §3 反例槽（每条必判）

| 槽号 | seq | 原件 | 段/句 | 槽型 | 针对原文（逐字） | 须具体化为 | 判定 | 理由／证据 |
|---|---|---|---|---|---|---|---|---|
| X-124-01 | 124 | G-CAND-131 | rule/1 | 正例 | 旧版外壳及其专属代码、历史说明不进入当前核心交接； | 给出最小正例，断言可观测结果与条款一致 | 不可达 | 独立工程契约不接收旧版外壳交付清单。index.json:4–7。 |
| X-124-02 | 124 | G-CAND-131 | rule/2 | 既有行为保持 | 保留所有已确认非旧版功能。 | 改造前后可观测输出逐项对比，差异为零 | 不可达 | 本对象没有原项目交接前后两份输入。独立工程功能义务按对应规则逐行核。 |
| X-124-03 | 124 | G-CAND-131 | rule/3 | 正例 | 原始工程不在需求访谈阶段修改。 | 给出最小正例，断言可观测结果与条款一致 | 不可达 | 当前阶段无原始工程访谈修改入口。 |
| X-125-01 | 125 | G-CAND-132 | rule/1 | 边界／唯一性 | 仅V5专属文件不交接，原项目其他真实源码（两份RAR所含非V5文件及原Yande.re JS）完整按原字节交接。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 不可达 | 本次契约无 RAR 原字节交付输入。冻结原脚本的项目约束仍适用。 |
| X-125-02 | 125 | G-CAND-132 | rule/2 | 正例 | 简化的是阅读入口，不删真实项目文件； | 给出最小正例，断言可观测结果与条款一致 | 不可达 | 此处无原项目阅读入口简化或删文件操作。 |
| X-125-03 | 125 | G-CAND-132 | rule/3 | 禁令反向 | 对非V5文件不得擅改其实现代码。 | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 不可达 | 此处无原非 V5 源码修改入口。 |
| X-125-04 | 125 | G-CAND-132 | rule/4 | 正例 | 删除V5依赖后的运行与功能完整性须另作实施验收。 | 给出最小正例，断言可观测结果与条款一致 | 不可达 | 独立工程没有移除原工程 V5 依赖的验收入口。 |
| X-675-01 | 675 | GM-015 | rule/1 | 边界／唯一性 | 相似度比较仅在同一画师的图片集合内进行，不跨画师比较。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 未排除 | E01。A/p 与 B/q 一起送入执行接缝。配对计划限定 A 不足以证明 executor.ensure 会拒绝从另一个调用点直送的 B/q。 |
| X-676-01 | 676 | GM-031 | rule/1 | 顺序 | 相似簇聚合在排序上优先于同一PID多页连续规则。 | 打乱输入顺序或并发时序，断言输出顺序仍符合条款 | 已排除 | A1 和 B1 已同簇，A1/A2 同 PID。由 orderKeys 唯一输出簇连续块，见 waterfall.json:50–71 及 cluster-order.test.js 用例声明。 |
| X-677-01 | 677 | GM-032 | rule/1 | 默认值 | 相似簇在瀑布流中默认展开，不必额外点击展开。 | 显式改写默认值，断言默认值未被硬编码 | 已排除 | 双成员簇首屏应直接有两张卡。GM-032 要求默认展示，并无可切换默认值。硬加开关超出原件。 |
| X-678-01 | 678 | GM-033 | rule/1 | 失败路径 | 相似簇在瀑布流按符合条件的新图对应的时间定位，不让旧图时间把整个簇拖到错误位置。 | 注入该失败，断言恢复／重试路径命中且无副作用残留 | 已排除 | 给旧页日期较早、合格新页较晚，前者不能替代新页定位。clusterTime 和视图日期读面有专门落点。此槽由旧日期反例触发，无需发明故障重试。 |
| X-679-01 | 679 | GM-034 | rule/1 | 正例 | 多个符合条件的新图关联同一个相似簇时，以最新的合格新图作为该簇定位基准。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 给同簇两个合格新页、一个更晚但不合格页。clusterTime 是取合格新页最新日期的单一承载点，cluster-order.test.js 带 GM-034。 |
| X-680-01 | 680 | GM-070 | rule/1 | 正例 | 相似簇无需额外提供手工拆簇、合簇等修正工具，遵循现有自动检索结果。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 给自动发现的簇后在卡片右键找拆／合动作。完整候选菜单只增加 DPY，cluster.test.js 明列 GM-070 负向缺席。 |
| X-681-01 | 681 | GM-085 | rule/1 | 既有行为保持 | 同一画师内的相似度判断沿用现有综合质量、覆盖等算法，不额外加入用户阈值设置。 | 改造前后可观测输出逐项对比，差异为零 | 未排除 | E02。覆盖率敏感的实际图像对可被错误解码或省略覆盖计算，逐门手造度量测试仍可能全部通过。候选未声明实际比较输入与保持基准的消费链。 |
| X-682-01 | 682 | GM-136 | rule/1 | 默认值 | 相似簇默认展开，不再额外加组别标记等冗余UI。 | 显式改写默认值，断言默认值未被硬编码 | 未排除 | E03。双成员簇可以自动展开但给每张卡加组标。测试表提到该负约束，生产页和视图均无 682 归属。 |
| X-683-01 | 683 | GM-300 | rule/1 | 正例 | 进入大画师瀑布流后可立即启动已准入图片的封面网络获取和相似度检索，无需滚动或手动“加载更多”才启动； | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E04。大画师已准入、首屏静置且 B06 未装配，声明明确跳过盖图阶段或不构造 admission。页面滚动与否都无法补足生产供货。 |
| X-683-02 | 683 | GM-300 | rule/2 | 正例 | 前端DOM仍按GM-197可见区域渲染，不跳过作品准入及GM-324发布门槛。 | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E13。给一个相似处理未结束且尺寸硬门待判的作品，同时把下一页 DOM 放到视口外。门的推进接口和页面可见渲染用例声明有落点，真实状态输入边仍未闭合。 |
| X-684-01 | 684 | GM-301 | rule/1 | 正例 | 发现一组就实时更新； | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E05。A 页面保持开启，配对首组完成、轮尚未 settle。内部 listLiveClusters 有读者，开放 SSE 没有声明的逐组发送者。 |
| X-684-02 | 684 | GM-301 | rule/2 | 正例 | 全部完成后提示‘当前勾选画师相似度检索完成’ | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E14。A 无顺序变化、整轮做完，当前可得完成事实。@B08 未装配则不能看到文本提示。 |
| X-685-01 | 685 | GM-302 | rule/1 | 正例 | 复用已完成旧旧配对； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | O1/O2 已成功后加入 N。planPairs 读取 listCompletedPairFacts，旧对复用落点明确，见 similarity.json:30–46、158–201。 |
| X-685-02 | 685 | GM-302 | rule/2 | 正例 | 新图须与每张旧图逐一配对，新图之间也要互相配对 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 两个旧页和两个新页的任务生成有必要配对职责与用例声明，期望 4 新旧对 + 1 新新对。 |
| X-686-01 | 686 | GM-303 | rule/1 | 正例 | 后台继续； | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E04/E07。抓取已经产出 A 的后台待办，页面关闭或重启后不开。跳过封面接缝和无启动消费都可使待办滞留。 |
| X-686-02 | 686 | GM-303 | rule/2 | 正例 | 抓取数据后封面缓存与相似检索持续后台执行，前台加载/下载/排列/检索最高优先 | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E06。背景封面与页对并发时，用户同时发起前台下载或检索。声明没有把同一前台信号接到背景资源让位点。 |
| X-687-01 | 687 | GM-304 | rule/1 | 正例 | 即使尚未重开画师瀑布流也自动后台继续； | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E07。重启后不访问 A 页面也应恢复。生产启动没有 resume 消费。 |
| X-687-02 | 687 | GM-304 | rule/2 | 正例 | 复用已完成配对 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 新轮遇到同画师前轮已完成对，listCompletedPairFacts／planPairs 提供复用。失败事实另有读面。 |
| X-688-01 | 688 | GM-319 | rule/1 | 扰动不变 | 同一画师整轮相似度检索期间持续计算保存结果，但不因每组新相似关系即时移动已显示卡片； | 改变该扰动源，断言可观测输出不变 | 已排除 | 轮未完成时保存两个相似组。view 的依赖面只读完成轮，live 结果与首屏排序来源分开。 |
| X-688-02 | 688 | GM-319 | rule/2 | 既有行为保持 | 整轮真正完成时按相似簇和既定排序对整个画师瀑布流统一重排，明确不保持当前滚动/观看锚点； | 改造前后可观测输出逐项对比，差异为零 | 未排除 | E11。开着页面时真实发生重排，应用和页面均可创建会话，登记的 applied 订阅又没有导出，唯一完成刷新到去锚点的路径不确定。 |
| X-688-03 | 688 | GM-319 | rule/3 | 正例 | 确实重排才提示已重排，通知规则见GM-320。 | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E14。实际未动顺序时不得报已重排。当前仅传完成事实，无 @B08 消费契约可断言用户所见。 |
| X-688-04 | 688 | GM-319 | rule/4 | 边界／唯一性 | 新作的入流只能按GM-324/325发布门槛执行。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 未排除 | E13。新作相似阶段尚未就绪而抓取发现成功，applySimilarity 与 markScanComplete 均未绑定到声明的生产调用。 |
| X-689-01 | 689 | GM-320 | rule/1 | 正例 | 相关相似度检索整轮真正结束时将完成状态与实际全流重排状态合并为唯一准确通知； | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E05/E14。完成且实际变化只应发一个准确提醒。数据库可存同时两项，流出口和右栏生产消费没有边。 |
| X-689-02 | 689 | GM-320 | rule/2 | 边界／唯一性 | 确实重排则提示检索完成且已重排，没有重排则只提示完成。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 未排除 | E14。相同顺序与变序的两轮都可得到事实，当前候选无法保证两条用户可见文案各只出现一次。 |
| X-689-03 | 689 | GM-320 | rule/3 | 正例 | 不重复弹窗、不误报； | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E11。SSE 和补取进入同一会话时可去重。同一页面存在第二会话创建的声明通路，去重表只在各自实例生效。 |
| X-689-04 | 689 | GM-320 | rule/4 | 正例 | 部分成功先入流不代表整轮检索完成。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 部分发布只从 gates-release 推进。完成态要求冻结相关轮 settle 且自身页对终态，发布事实自身不产生完成。 |
| X-751-01 | 751 | GM-013 | rule/1 | 正例 | 新绑定平台历史作品的已看状态仍按DPY历史标记点及其人工更新逻辑处理，不自动替用户标记已看。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 已有标记与无标记分别绑定新平台。seenStateOf 读取边界，持久标记只经用户意图的 settleTarget，绑定动作没有新写面。 |
| X-752-01 | 752 | GM-040 | rule/1 | 正例 | 在图片上使用右键操作明确设置DPY历史标记点； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 卡片右键点标记后才进入确认，三条生产组件／工厂消费边及 API 端点已在契约，见 web.json:151–197。 |
| X-752-02 | 752 | GM-040 | rule/2 | 正例 | 所勾选画师分别计算对应边界，绝不凭滚动自动修改标记。 | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E10。A/B 同时选中，A 有可定位账号，B 有同平台多个账号。两组完整账号边界无确定生产输入。滚动写入禁令有承载。 |
| X-753-01 | 753 | GM-045 | rule/1 | 正例 | 多个画师更新历史标记点时各自独立处理； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | A 成功时 B 失败，target 事务单位分别结算，记录结构分开。 |
| X-753-02 | 753 | GM-045 | rule/2 | 既有行为保持 | 成功者保留，失败者可重试，不全体回滚。 | 改造前后可观测输出逐项对比，差异为零 | 已排除 | 重试 B 的失败集合时不重跑 A。index.json:31–35 保留失败终态与原决定，确认组件承载失败集合重试。 |
| X-754-01 | 754 | GM-046 | rule/1 | 正例 | 更新画师DPY历史标记点前需用户确认，避免误操作； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 取消应观察到零 markDpy。确认后才允许路由调用 mark。组件、工厂和接口各有对应落点。 |
| X-754-02 | 754 | GM-046 | rule/2 | 正例 | 不额外构造撤销机制。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 已成功标记后操作面只能新设标记或重试失败项，未声明撤销入口或撤销态，见 index.json:24–35。 |
| X-755-01 | 755 | GM-092 | rule/1 | 扰动不变 | 此前抓取失败而后又抓到的作品可在重启/手动刷新后按后续补扫规则进入候选，不因原DPY边界简单漏掉。 | 改变该扰动源，断言可观测输出不变 | 未排除 | E07/E08。A 的预边界作品先抓取失败后重新抓到，重启不访问页面时重扫恢复缺生产消费。筛选的补回读面无法自行恢复队列。 |
| X-756-01 | 756 | GM-093 | rule/1 | 禁令反向 | 合格的补回/漏抓新图可突破已下载或历史边界的特定筛选限制，但不得突破图片尺寸等硬性准入。 | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 已排除 | 对已发布补回页解除已下载或历史筛选，尺寸未过的页不会由卡片读面进入投影。承载点是 filter 与 repository 的不同输入面。 |
| X-757-01 | 757 | GM-121 | rule/1 | 正例 | 人工更新DPY标记后不即时强制过滤掉当前瀑布流已有图片。 | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E17。确认后浏览器立即调用刷新，可在 server 正常返回的同时使已显示页消失，候选生产模块对 757 只分配了路由返回职责。 |
| X-758-01 | 758 | GM-122 | rule/1 | 正例 | 软件重启时能够恢复未完成的DPY历史标记计算。 | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E10。持久化未完成 target 后杀进程并重启，依赖图没有生产消费者启动 resume，故仅查库不能恢复计算。 |
| X-759-01 | 759 | GM-123 | rule/1 | 正例 | 前一个历史标记计算未结束时允许提出新的标记请求，需协调处理防止旧计算覆盖新决定。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 先排 R1、再排 R2，R2 先 settle 后 R1 才返回。index.json:31–35 的决定序及唯一仲裁使 R1 不能覆盖 R2。 |
| X-760-01 | 760 | GM-184 | rule/1 | 正例 | 同一画师同平台多个账号共用一套该画师该平台的DPY历史标记要求。 | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 同一 A+P 已绑 P1/P2，写目标边界用共同键。两份账号计算结果各记，不生成两套 marker。 |
| X-761-01 | 761 | GM-185 | rule/1 | 边界／唯一性 | 只有该画师同平台所有已绑定账号都满足成功条件，才算完成该平台DPY历史标记更新。 | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 未排除 | E10。A+P 的 P1/P2 中 P2 失败。外部注入只交来 P1 的成功，allAccountsSucceeded 缺完整名单输入，仍有误判成功路径。 |
| X-1041-01 | 1041 | G14 | rule/1 | 顺序 | 同一画师一轮相似度检索全部完成后，按Q319最终Locked规则统一更新该画师瀑布流全体卡片顺序，不保护当前正在浏览的图片或滚动位置。 | 打乱输入顺序或并发时序，断言输出顺序仍符合条款 | 未排除 | E11。当前页面收到旧锚场景下的真正完成，服务器计算全序，页面合格事件接线和全会话唯一消费仍有未决。 |
| X-1041-02 | 1041 | G14 | rule/2 | 边界／唯一性 | 通知内容沿用既有提醒需求，展示位置按最新A01右侧固定通知栏执行，将Q301的检索完成通知与Q319的重排通知合并为一次：若本轮确实导致作品顺序发生变化，则只提示一次“相似度检索完成，瀑布流顺序已重排”； | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 未排除 | E14。真实变序后只能取到 facts，当前没有 A01 固定右栏消费该事实并显示指定文本一次。 |
| X-1041-03 | 1041 | G14 | rule/3 | 禁令反向 | 若没有发生作品顺序变化，则只提示“相似度检索完成”，不得误报已重排。 | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 未排除 | E14。不变序完成仍须显示指定内容，依赖原件要求的用户可见输出未登记。 |
| X-1041-04 | 1041 | G14 | rule/4 | 禁令反向 | 不得连续弹出两次提醒，不得再弹出单独通知窗； | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 未排除 | E11/E14。同轮 SSE 加补取若分落两个会话，可对同一个完成各提示一次，候选没有明确唯一工厂和 A01 消费出口。 |
| X-1041-05 | 1041 | G14 | rule/5 | 正例 | 统一右侧栏是用户明确新要求。 | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E14。正常打开 A01，完成事件可到达而右侧固定栏为空，或者消费方选择另弹窗口。当前表止于 B08 事实载荷。 |
| X-1041-06 | 1041 | G14 | rule/6 | 正例 | 检索进行期间的相似关系计算与保存不即时调整卡片位置； | 给出最小正例，断言可观测结果与条款一致 | 已排除 | 轮运行中 pair 落账，Waterfall view 只按已完成轮取簇。该职责和依赖承载保存继续、现有卡片不即移。 |
| X-1041-07 | 1041 | G14 | rule/7 | 正例 | Q314新作品及时加入瀑布流继续有效。 | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E13。A 存在合格新作且没有整轮完成前后的顺序变化保证。必要相似或扫描成功回执无生产消费宣告，新作及时入流未闭合。 |
| X-1068-01 | 1068 | RUN-02 | rule/1 | 边界／唯一性 | 仅相关整轮相似度真正结束后，统一全流重排且不保护观看/滚动位置； | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 未排除 | E11。注入 SSE 原始完成消息而核实 GET 暂失败，页面若订阅未经核实的消息可提前回顶，登记的 applied 未暴露给实际页面边。 |
| X-1068-02 | 1068 | RUN-02 | rule/2 | 边界／唯一性 | 若确实重排与检索完成合并为一条通知，否则仅完成通知； | 取边界值上下各一档、或唯一性之外的样本，断言行为符合条款 | 未排除 | E14。比较两轮顺序相同／变化，B08 接口未承载二选一且一次的用户可见结果。 |
| X-1068-03 | 1068 | RUN-02 | rule/3 | 正例 | 普通非该事件后台更新仍保位； | 给出最小正例，断言可观测结果与条款一致 | 未排除 | E15。用户滚到中间，收到普通新作后台刷新，契约中找不到页面对普通刷新的保位输入。候选只明确重排完成回顶。 |
| X-1068-04 | 1068 | RUN-02 | rule/4 | 禁令反向 | 部分成功先发布不得宣称检索整轮完成。 | 构造使该禁令成立的输入或调用，断言被拒绝／不可观测 | 已排除 | 部分成功仍有本轮待算记录时，index.json:10–14 的完成门要求自身页对终态与自身相关轮 settle。发布不会改这两项条件。 |

## §4 自补反例（≥3 条，清单外）

| 编号 | 反例（输入 → 预期可观测错误） | 判定 | 理由 |
|---|---|---|---|
| S-01 | 服务在无相似域时仍需提供 DPY 标记及筛选。组合根从同一个相似装配模块取 DPY 和相似工厂，移除该模块会切断 DPY 仓库输入。 | 未排除 | E20 两个工厂都有 wiring/main 的生产消费，wiring.json:75–100 明列 createDpyFoundation 对 dpy/repository 的依赖。两输出不共灭，B27。 |
| S-02 | 新准入页进入 ensure，度量提供方返回对象，比较器消费方按不同参数结构调用。两个名称都能过结构校验，正常配对会取不到比较结果。 | 未排除 | E18 六个比较导出只有名字。执行器有 metricsOfPair、comparePair 两条边，没有参数或返回契约。合法页对即可到达，B15。 |
| S-03 | 相似轮断线补取退出后，用户仍要右键确认 DPY。移走相似 GET 客户端所在模块会断另一个独立的 markDpy POST。 | 未排除 | E20 的生产读者分别是 web/similarity-session 与 web/dpy-confirm。web.json:52–71 同一文件导出两类操作，B26。 |

## §5 结论

§2 共 58 行，21 `in`、29 `partial`、1 `out`、7 `非义务`。§3 共 58 槽，21 已排除、30 未排除、7 不可达。§4 三个独立场景均未排除。阻断按需要独立整改的根因计，同一根因命中多个规则句或测试模块计一次。

| 编号 | 阻断根因 | 复核入口 |
|---|---|---|
| B01 | 测试模块均为声明，可运行证据缺失。 | C01、E16 |
| B02 | 同画师不变量未绑定到所有生产配对入口。 | 675-01、E01 |
| B03 | 比较算法沿用缺回归输入消费边，覆盖度从封面进入判定的证据未闭合。 | 681-01、E02 |
| B04 | 无额外组标这一义务仅归测试，生产变更没有承载。 | 682-01、E03 |
| B05 | 无滚动首屏预热与后台封面供货链未闭合。 | 683-01、686-01、E04 |
| B06 | 运行中实时进度及相似完成事实没有完整的服务端发布边。 | 684-01、689-01、E05 |
| B07 | 背景封面和比较未接前台资源优先级。 | 686-02、E06 |
| B08 | 抓取重扫、相似轮及 DPY 的持久恢复缺生产启动消费者。 | 686-01、687-01、755-01、758-01、E07/E08/E10 |
| B09 | M5 的扫描完成及相似回执进入统一发布门的接线缺口。 | 683-02、688-04、1041-07、E13 |
| B10 | 选中画师、全部绑定账号及账号边界的生产供货未闭合。 | 752-02、761-01、E09/E10 |
| B11 | 会话实例归属、核实后的完成通知出口及页面唯一刷新未闭合。 | 688-02、689-03、1041-01/04、1068-01、E11 |
| B12 | 合并完成通知、准确提示文案及 A01 固定右栏的消费契约缺失。 | 684-02、688-03、689-01/02/03、1041-02/03/04/05、1068-02、E14 |
| B13 | DPY 成功确认后保留当前卡片只有用例和路由返回归属。 | 757-01、E17 |
| B14 | 普通后台更新保位没有接到页面刷新职责。 | 1068-03、E15 |
| B15 | 跨域公开面只有名字，调用签名和事件载荷未入契约。 | C03/C06、S-02、E18 |
| B16 | 有新增公开面无读者，内部入口被列为导出，DPY 组件装配权有重叠声明。 | C09/C10、E09/E19 |
| B17 | 抓取持久事实与重扫队列读写没有共灭。 | crawl/repository |
| B18 | DPY 读侧已看投影与写侧仲裁、成功门槛没有共灭。 | dpy/marker、dpy/marker-test |
| B19 | 发现实时簇与按簇重排没有共灭。 | similarity/cluster、similarity/cluster-test |
| B20 | 跨轮页对事实与轮次／发布簇仓储输出没有共灭。 | similarity/repository |
| B21 | 相似轮查询与手动刷新补扫的 HTTP 输出没有共灭。 | waterfall/routes |
| B22 | 黑名单过滤与 DPY／下载筛选例外没有共灭。 | waterfall/filter |
| B23 | 已发布卡片与准入前、DPY 独立读取没有共灭。 | waterfall/repository |
| B24 | 补取 URL 与游标／范围状态没有共灭。 | web/similarity-model、waterfall/similarity-model-test |
| B25 | 默认展开与完成通知／回顶的端到端断言没有共灭。 | waterfall/cluster-spec |
| B26 | 前端相似补取与 DPY 提交没有共灭。 | web/waterfall-api、S-03 |
| B27 | DPY 基础域和相似域的组合根输出没有共灭。 | wiring/similarity、S-01 |

B05M5_PLAN_REVIEW: FAIL/27
