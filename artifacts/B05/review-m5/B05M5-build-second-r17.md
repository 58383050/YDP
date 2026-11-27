## §1 结论

B05M5_BUILD_REVIEW_SECOND: PASS 2 / FAIL 3

R16-01 底层存储独立，R16-02 冗余回调判定删除且时序无回归。新增三项阻断：轮次合并投影与两个直转输出不共灭（R17-01），生产模块重新提供旧平面兼容接口（R17-02），runner／executor 分发面仍外露 11 个对本端口零读者的键（R17-03）。28 组计划内 Node 证据、定向、全量及四校验器通过。本轮增量二审 FAIL。

## §2 I4 候选冻结

仓根对冻结表九路径实测。七件完整 SHA-256 匹配，两件用例按派单 16 位前缀匹配，长度 9/9。下表记录完整实测 SHA。工作树只写本报告，后续探针和 gate 在 `D:/tmp` 隔离运行。

| 路径 | 字节 | 实测 SHA-256 |
|---|---:|---|
| `src/server/similarity/repository.js` | 1938 | `A76BA42B838D5704B8F8F690E8C5EA237C6E2D3E8369981246B0D321A51FC3B7` |
| `src/server/similarity/round-store.js` | 6910 | `6F322394BF17F5E137730DAA5911F0553377EADE1A5921F8C24FC00DA047CB3F` |
| `src/server/similarity/cluster-store.js` | 3789 | `D830587DCCA2E0545E4EDDB924A7AAD79DE192FEBA14C894D18DF508872F66A2` |
| `src/server/similarity/pair-store.js` | 3117 | `7D211D9290641733B75685AA8600B57F61686F55D764DD130B2049364F37E98D` |
| `src/server/similarity/commit.js` | 1810 | `A5CA704E0E089EB10F605FECD559749D85CD8CADAEB0A5E32C6956A22449D8D9` |
| `src/server/similarity/round-view.js` | 1113 | `CBCA518CE565090A47BA47455595B1EAAF839F2D2CBC80B08F90E5DD8BA9824C` |
| `src/web/waterfall/similarity-session.js` | 19297 | `E9D72EA126826A3467D735EE822C6C9BAD9B5F9A16CB6639035271440DA47F0F` |
| `tests/unit/similarity/676-store-commutual.test.js` | 4004 | `9452F6107043A08DB4F49DFA883B4BF1627F9ADC752C60F175FD5EF23B7AA489` |
| `tests/unit/waterfall/688-s03-timer-guard-single.test.js` | 4168 | `1031BEDB15587B3C21E1951D6BE9A2F6AA27867A68BE659E9196758AEA4FA988` |

收尾重算九件长度、SHA-256、mtime 与首测完全一致。同口径 181 件逐文件哈希、字节、mtime 亦一致，无 I4 漂移。

## §3 R16-01 与 R16-02

### R16-01 · 底层持久化拆分闭合

命令 `node <D:/tmp 自建目录>/probe.mjs`，仓根为 CWD。用 `DatabaseSync(':memory:')` 迁移，分别删表，用候选各店及生产 executor 复演。实际 stdout：

```jsonl
{"case":"drop-clusters","round":"running","first":"match","reused":"match","facts":1,"missing":"no such table: similarity_cluster","materialize":"no such table: similarity_cluster"}
{"case":"drop-pairs","before":"c1","after":"c1","members":2,"readPair":"no such table: similarity_pair","writePair":"no such table: similarity_pair"}
```

退出 0。删簇后页对落账和反向复用正常，簇读写报缺表；删页对后簇读写正常、仍保号 c1，页对读写报缺表。原先 runner／read／executor 共享的平面仓库已从生产装配移除。对新增 `round-view` 的共灭另判 §4，未以这组存储层探针替代它。

### R16-02 · 闭合

`similarity-session.js:159–164` 的回调内已无零订阅判断。`:156` 建 timer、`:258` 串行链执行门槛和最后注销清 timer 均保留。命令 `node <D:/tmp 自建目录>/probe.mjs`：首失败后显式 open 阻塞第二次 GET，分别先注销再到期，或先到期入链再注销，最后放行在途 GET。另用真实时钟等待 5250 ms 后重复第二路。stdout：

```jsonl
{"how":"candidate","when":"before","gets":2,"timers":[]}
{"how":"candidate","when":"after","gets":2,"timers":[]}
{"how":"broken","when":"before","gets":2,"timers":[]}
{"how":"broken","when":"after","gets":3,"timers":[]}
{"clock":"real","untilUnmount":2,"afterInFlightGets":2}
```

退出 0。变体仅内存删除链上门槛，第三次 GET 复现。两项探针均已自清理。

## §4 增量与结构

### I1—I3 与实调接口

- **I1 完备性。** 用 `D:/tmp/r28m3` 的 174 件 r15 镜像及 r16 报告的六件已核 SHA 重建上一轮清单，聚合 `6203a6c6fb4553023db7badb56dbaf7a0181f1775a335b527479bd9a16281ab2` 与 r16 相同。以文件路径排序、再拼 `path<TAB>sha256<TAB>bytes<LF>`。本轮同口径 181 件，新增 7、改 3、删 0。七件新增是五模块及两用例，三件修改是 repository、session、wiring。wiring 已由 r39 申报，派单九件未单列其哈希，实测 `3663 B / 54dc084fe9b81dcbb57ca80e77a4efdd4335dde80dc459ef30eb71fcdd4b77bf`，前后均核。候选聚合 `5114bfc5dbb39f9c21828405af366b48b5b6ae0564e02fd953e504d4fcdc27b5`，无未申报差异。
- **I2 红→绿。** 临时副本把回调入口判定加回，原样 `688-s03-timer-guard-single.test.js` 得 `2/3 EXIT=1`，仅形状断言红；撤销后 `3/3 EXIT=0`。删链上护栏的行为负对照实得额外 GET，见 §3。簇、页对互相隔离的双向真库对照及事务回滚见 §3、下文。
- **I3 消费面。** 对全部 `repository.<方法>(…)` 调用去重后，与实际构造的端口键比对：runner 用 10、暴露 19；executor 用 3、暴露 5；read 用 5、暴露 5。每个所需函数可调用。runner 仍经 commit 写簇，executor 仍从页对端口取用，read 仍从 view 端口取用。未发现生产消费方凭旧对象形状进入调用。多余键及旧形状的实际读者见阻断。

I2 补证：在 `D:/tmp` 镜像中让 `pair-store.savePairFact` 在落账前先读簇表，原样 `node --test tests/unit/similarity/676-store-commutual.test.js` 为 1/2，退出 1，首条报 `no such table: similarity_cluster`；撤销后 2/2，退出 0。此为重新引入跨店依赖的负对照。

状态索引独立输出至临时文件：`node tools/export-contract.mjs --out <D:/tmp 临时文件>`，`SNAPSHOT modules=262 seq=34/30 missing=2 state=0`，缺 124、125，退出 0。索引仅用于对照，顶层绑定、工厂状态和读写方以本节实读为准。

### 结构四条

| 模块／子条 | 移走所回答的问题后实际失效的输出 |
|---|---|
| `round-store.js` | 移走轮次记录，开轮、页成员登记、running 条件资格、轮身份及完成序的存取同时失效。读实现 `../db.js` 的事务导出。 |
| `cluster-store.js` | 移走整轮簇持久化，保号替换与簇成员读共同失效，实跑见 §3。仅依赖 `clusterKey`。 |
| `pair-store.js` | 移走已执行或失败的页对事实，完成／失败落账、单对反查与轮／画师复用查询共同失效，实跑见 §3。仅依赖事务及 `normalizePair`。 |
| `commit.js` | 移走「核对 running 资格并按同一页集事务写入簇」，物化和完成提交共同失效。依赖事务、所注入两店的方法。 |
| `round-view.js` | 移走轮＋簇组合投影，`getRoundById/getLatestRound/listCompletedRoundsAfter` 的合并分支失效。直接输出纯轮元数据和纯簇列表仍工作，见 R17-01。零 import。 |
| `repository.js` | 移走装配，各店实例及消费方注入面均失去来源。它调用五个工厂导出，无业务 SQL，另外复原旧扁平公开形状，见 R17-02／03。 |
| 接口方向 | 新五文件 import 单向，纯 `cluster.js` 无回边；轮视图和事务协调均通过公开注入，不跨店读写内部状态。 |
| 组合与状态 | 新五文件、仓库、wiring、会话未新增 `extends`。工厂闭包与事务内部持有可变值，模块顶层的 `COLUMNS` 是常量字符串。 |

事务独立反证：在内存 SQLite 添加临时触发器，让写完新簇后的完成迁移抛 `r17-test`。实跑 `{"case":"atomic","reason":"r17-test","status":"running","clusterAnchorAfter":1}`，未写完的簇替换回滚，前一 running 版本保持。

### 本轮新增阻断

**R17-01 · 新轮次读投影把独立的直转输出留在合并模块（要求 2 单一职责）。** `round-view.js:11–17` 的 `getLatestCompletedRound` 和 `listClusters` 不经过 `withClusters`。用 §3 同一个临时探针先写入两个成员并完成一轮，再分别删簇两表和删轮两表（后者只在内存库关闭外键以观察已有簇）。实际：

```jsonl
{"mode":"drop-clusters","merged":"no such table: similarity_cluster","metadata":1}
{"mode":"drop-rounds","merged":"no such table: similarity_round","listClusters":["c1"]}
```

两次退出 0。移走合并投影所需的问题后，仍有两类可用输出，而且 production read 实际消费两类。此处是新增 view 职责，底层存储拆分仍成立。

**R17-02 · 生产模块新保留旧形状兼容层（要求 3）。** `repository.js:33–45` 的 `createSimilarityRepository` 把拆出的店重新展平成旧接口，`rg -n createSimilarityRepository src` 只命中自身定义；调用者是未改接线的测试及 e2e 夹具。用 `node <D:/tmp 自建目录>/probe.mjs` 的加载变体移掉这个导出，真实 `wiring/similarity.js` 经进页仍完成 `completion=completed completedSeq=1`，旧接口变 `undefined`。隔离副本同一删除下 `node --test tests/unit/similarity/676-cluster-persist.test.js` 在 import 报 `does not provide an export named 'createSimilarityRepository'`、退出 1；原样 2/2、退出 0。该层只为保留旧调用形状，生产没有业务消费者承担它。

**R17-03 · 新端口额外分发给无调用方的 11 个键（要求 4）。** `repository.js:19–28` 的 executor 直接拿全 pair-store，runner 展开两店。代码与实际对象交叉实测未读键如下：

- runner `getCompletedPairFact,getLatestRound,getRoundById,listCompletedRoundsAfter,listRoundPages,markCompleted,recordPairFailure,runningRoundOf,savePairFact`
- executor `listCompletedPairFacts,listPairFacts`

在同一临时探针仅按消费方真实调用面裁剪端口，19→10 与 5→3 后真实进页仍 `completion=completed completedSeq=1`，退出 0。key 在别的端口有用途，不改变本端口没有调用方的事实。

## §5 五条最高要求

### 最高要求逐条表态

1. **功能完整。** 候选定向和全量 Node gate 均绿。R16-01／02 的功能证据见 §3。30 个 seq 中，124／125 依 `m5-plan.md:11–12` 不涉及。其余 28 个有当前候选的 Node 证据入口，详见下表。按计划保留按账号历史边界事实、B06 真实封面和 B08 通知渲染的交付边界。本轮未构建或跑浏览器，682、1068 的浏览器专属行为未在本轮独立复量。
2. **模块化。** 依赖、组合与状态检查通过。新增轮次读投影的直接输出不能共灭，单一职责未通过（R17-01）。体积机检通过。
3. **禁止补丁套补丁。** 持久化和联合提交各自维持单一写权威，兼容层条款未通过（R17-02）。
4. **禁止给不存在的东西加判定、校验。** 回调旧冗余已删，生产端口额外公开 11 个对指定消费者零读者的键（R17-03），本条未通过。
5. **必须留下良好的修改空间。** 存储层的表归属清楚，组合根保持旧、新两套形状，读投影同时维持混合与直转面。单接口变化仍牵涉这些面，本条随 R17-01／02／03 未通过。



### seq 证据

在独立 `D:/tmp` 副本按 `tests/**/<seq>-*.test.js` 分组，用 `node --test <该组文件>` 实跑，28 组各退出 0。表列每组一个索引文件与整组结果，保留 `m5-plan.md:11–40` 约定的交付边界。

| seq | 代表用例文件 | 组通过／总数 | 边界 |
|---:|---|---:|---|
| 124 | 计划中 V5 无实现落点 | — | 不涉及 |
| 125 | 无 V5 专属交接项 | — | 不涉及 |
| 675 | `675-artist-scope.test.js` | 2/2 | 计划内 |
| 676 | `676-cluster-pages.test.js` | 5/5 | 计划内 |
| 677 | `677-cluster-time.test.js` | 1/1 | 计划内 |
| 678 | `678-cluster-old-only.test.js` | 1/1 | 计划内 |
| 679 | `679-cluster-visibility.test.js` | 1/1 | 计划内 |
| 680 | `680-cluster-order.test.js` | 4/4 | 计划内 |
| 681 | `681-comparator-immutable.test.js` | 5/5 | 真实封面链 @B06 |
| 682 | `682-cluster-e2e.test.js` | 1/1 | 投影证明，浏览器未复量 |
| 683 | `683-entry-drive.test.js` | 21/21 | 生产封面供给 @B06 |
| 684 | `684-round-complete-once.test.js` | 51/51 | 执行 @B06、渲染 @B08 |
| 685 | `685-pair-reuse.test.js` | 2/2 | 真实执行 @B06 |
| 686 | `686-crawl-settle-drive.test.js` | 5/5 | 真实执行 @B06 |
| 687 | `687-resume-drive.test.js` | 2/2 | 真实执行 @B06 |
| 688 | `688-order-projection.test.js` | 26/26 | 真实簇结果依赖封面链 |
| 689 | `689-http-sse-contract.test.js` | 33/33 | 通知渲染 @B08 |
| 751 | `751-marker-boundary.test.js` | 1/1 | 计划内 |
| 752 | `752-route-provider-unavailable.test.js` | 2/2 | 逐账号历史事实不属本批 |
| 753 | `753-mark-targets.test.js` | 2/2 | 逐账号历史事实不属本批 |
| 754 | `754-confirm-single-gate.test.js` | 4/4 | 计划内 |
| 755 | `755-rescan-origin.test.js` | 2/2 | 补扫沿用 @B04 |
| 756 | `756-recovery-filter.test.js` | 3/3 | 计划内 |
| 757 | `757-no-refresh.test.js` | 1/1 | 计划内 |
| 758 | `758-resume-arbitration.test.js` | 5/5 | 计划内 |
| 759 | `759-newer-wins.test.js` | 2/2 | 计划内 |
| 760 | `760-account-gate.test.js` | 1/1 | 计划内 |
| 761 | `761-platform-complete.test.js` | 1/1 | 逐账号历史事实不属本批 |
| 1041 | `1041-apply-result.test.js` | 26/26 | 通知渲染 @B08 |
| 1068 | `1068-out-of-scope.test.js` | 3/3 | 渲染 @B08，浏览器未复量 |

## §6 gate

派单同时给出 gate 项与仓内禁止执行约束。在 `D:/tmp` 快照上运行以下命令。快照复制 `src/tests/tools/ledger/sources/_intake` 与支持文本（含 Node 会发现的归档测试），依赖以只读路径链接解析。九件冻结字节前后 9/9；临时目录、依赖链接及测试输出已清理。工作树未执行测试、构建、提交。

| 命令 | 末行或实测统计 | 退出 |
|---|---|---:|
| `node --test` 加 92 个 similarity／waterfall unit＋integration 文件 | tests 268 / pass 268 / fail 0 / cancelled 0 / skipped 0 / todo 0 | 0 |
| `node --test` | tests 1363 / pass 1362 / fail 0 / cancelled 0 / skipped 1 / todo 0 | 0 |
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 | 0 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） | 0 |
| `node tools/verify-batch-table.mjs B05` | PASS BATCH-TABLE B05 | 0 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=1207 | 0 |

按钩子十一种扩展名扫描 `src/tests`，`COUNT=0`。全量未出现 B09 或其他失败。校验器按 key 汇总，全绿不覆盖同名键跨不同端口重复外露的 R17-03。
