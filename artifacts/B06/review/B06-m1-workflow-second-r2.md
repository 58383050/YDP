SECOND_REVIEW_FULL: PASS/0

# B06 M1 工作流改动全量二审 r2

## 1. Q3 对齐

**PASS。** 对象为本轮共用清单、派单、模板、渲染器与六条探针。施工 seq 均按工作流义务核对。

| 诊断 Q3 行 | 清单条目 | 对应义务 |
|---|---|---|
| 诊断 :37，721 | 清单 :21，Q3-1 | 双无键换版，旧图留盘，第二次请求独立建任务并落新版字节，证据并入逐 seq 行 |
| 诊断 :38，726 | 清单 :31，Q3-2 | GM-207 前段等键共享和后段异版本管理分列 |
| 诊断 :39，728 | 清单 :43，Q3-3 | 双无键旧任务仍在办，新版队列回执及文件字节 |
| 诊断 :40，735 | 清单 :53，Q3-4 | 准入新版后再次请求，任务数与在盘文件数 |
| 诊断 :41，736 | 清单 :63，Q3-5 | 当前版本与卡片、预览、定位实际字节对账 |
| 诊断 :42，公开面 | 清单 :73，Q3-6 | 各自返回对象上的 `recovery` 和 `stop` 与生产消费对应 |

诊断见 `artifacts/B06/review/B06-m1-miss-diagnosis-r1.md:33`。清单为 `D:/tmp/b06-m1-checklist.md`。§2 六项穷尽 Q3，§3 八项与 `D:/tmp/body-b06-review-r14.md:33` 起八行逐字相同，实测 `R14_IDENTICAL=8`。

## 2. 六条探针复跑

**PASS。** 从仓库根目录对每个文件独立执行 `node --test --test-reporter=tap <第 6 节的探针绝对路径>`。红侧用 `Remove-Item Env:B06_PROBE_ROOT -ErrorAction SilentlyContinue`，探针默认读 r9 隔离树。绿侧设置 `$env:B06_PROBE_ROOT=(Get-Location).Path`。测试数据库与落盘文件均在本轮临时目录下。以 `candidate-end.json` 逐文件复算 SHA-256，结果为 `R9_SNAPSHOT_FILES=820 HASH_MISMATCH=0`。TAP 保存于 `D:/tmp/b06-m1/evidence-r2/final-{r9,worktree}-*.tap.txt`。

| 探针 | r9 退出码、计数与末行 | 工作树退出码、计数与末行 |
|---|---|---|
| Q3-1 | 1，0 pass / 1 fail，`# duration_ms 345.7829` | 0，1 pass / 0 fail，`# duration_ms 342.0287` |
| Q3-2 | 1，1 pass / 1 fail，`# duration_ms 671.3647` | 0，2 pass / 0 fail，`# duration_ms 683.2492` |
| Q3-3 | 1，0 pass / 1 fail，`# duration_ms 350.0735` | 0，1 pass / 0 fail，`# duration_ms 349.9774` |
| Q3-4 | 1，0 pass / 1 fail，`# duration_ms 316.266` | 0，1 pass / 0 fail，`# duration_ms 364.1178` |
| Q3-5 | 1，0 pass / 1 fail，`# duration_ms 532.2154` | 0，1 pass / 0 fail，`# duration_ms 507.6804` |
| Q3-6 | 1，0 pass / 1 fail，`# duration_ms 898.265` | 0，1 pass / 0 fail，`# duration_ms 876.4066` |

各侧共 7 个用例。r9 的 6 个失败均命中对应业务或公开面断言。Q3-2 的等键共享子用例在 r9 已通过。工作树共 7 pass / 0 fail。

## 3. 清单可判性

**PASS。** 下表以清单行、真实夹具及目标断言三方互证。

| 条目、清单位置 | 判什么／反例怎么造／什么算红 | 红 → 绿的实测锚点 |
|---|---|---|
| Q3-1，:23 | 两个内容键均为 NULL 的版本，先下载旧图，再换版请求。旧图短路或任务、文件、字节对不上即红。 | `Q3_1` 旧图在盘，第二次 `local_complete`、任务 1／文件 1 → 创建任务 2、任务 2／文件 2、第二份字节 `q3-1-p-original-v2`。两侧版本键均为 NULL。 |
| Q3-2，:33 | 分别构造后段双无键、前段异站等键。各在临时图库写入真文件，判下载态及预览／定位。后段借旧档或前段共享断开即红。 | 后段 `Q3_2A` 有盘上字节 `q3-2-old-original`，`downloaded/present=1`、两端取 910 旧档 → `not_downloaded`、两端路径 `null`。前段 `Q3_2B` 两侧均 `downloaded`、卡片 `relPath:null`、预览和定位取 302 共享档。 |
| Q3-3，:45 | 挂起旧任务传输，新增无键版本后请求，再查任务及落盘结果。复用旧任务，或无法各留一份即红。 | `Q3_3` 第二次 `task_exists`、`created:false,id:1` → `created:true,id:2`。`Q3_3_AFTER` 任务 2／文件 2，实际字节为 `q3-3-p-original-v1`、`q3-3-p-original-v2`。 |
| Q3-4，:55 | 由准入服务确认 v2，再请求下载。第二次短路或任务／在盘文件任一计数不等于 2 即红。 | `Q3_4_ADMIT` 两侧均 `versioned`，`Q3_4` 的 `local_complete`、任务 1／文件 1 → 任务 2／文件 2。 |
| Q3-5，:65 | v2 准入后尚未下载，卡片报已下载或预览、定位给出本地旧文件即红。 | `Q3_5_ADMIT` 两侧均 `versioned`。`Q3_5` 从 `downloaded`、两端读取 `q3-5-p-original-1800x800`，到 `not_downloaded`、预览与定位的路径和字节均为 `null`。 |
| Q3-6，:75 | 用真库装配两个域返回对象。逐键追到工厂与局部绑定。键存在且该对象的生产读者为 0 即红。 | 见下表。真实读者、错对象和同名遮蔽的对照均实际执行。 |

| 场景 | 对象与键 | present | prodReaders | testReaders | verdict |
|---|---|---:|---:|---:|---|
| r9 | waterfallDomain.recovery | true | 0 | 2 | TEST_ONLY/ZERO_READER |
| r9 | downloadDomain.stop | true | 0 | 1 | TEST_ONLY/ZERO_READER |
| 当前工作树 | waterfallDomain.recovery | false | 0 | 1 | ABSENT |
| 当前工作树 | downloadDomain.stop | false | 0 | 0 | ABSENT |
| 真实读者控制 | waterfallDomain.recovery | true | 1 | 2 | PRODUCTION_READER |
| 真实读者控制 | downloadDomain.stop | true | 1 | 1 | PRODUCTION_READER |
| 错对象控制及同名遮蔽控制 | waterfallDomain.recovery | true | 0 | 2 | TEST_ONLY/ZERO_READER |
| 错对象控制及同名遮蔽控制 | downloadDomain.stop | true | 0 | 1 | TEST_ONLY/ZERO_READER |

控制命令与本节 Q3-6 命令相同，将 `B06_PROBE_ROOT` 分别设为 `D:/tmp/b06-m1/controls/prod-reader`、`D:/tmp/b06-m1/controls/wrong-owner`。在错对象树中增加同名遮蔽、注释或真实别名的临时对照，只读扫描该样本，随后移除临时对照文件。真实读者 `exit 0`，错对象和同名遮蔽各 `exit 1`。另以工厂导入别名、`const` 别名、解构、可选静态下标构造真实读者，结果 `exit 0 / # pass 1 / # fail 0`，末行 `# duration_ms 913.4695`。原始 TAP 为 `D:/tmp/b06-m1/evidence-r2/after-control-*.tap.txt`。

## 4. 派生单单一表示

**PASS。** 两单的判据正文均指向共用清单，经统一报告路由表保留两个独立输出。两单的免验句相同。一审无需读取既有报告，二审可读取一审产物，并在上一轮 FAIL 栏引用实际存在的二审 r9 §5。`ROOTCAUSE_ALIGN` 分工只见于清单 :12。

`node D:/tmp/b06-m1/render-dispatch.mjs --check` → `PASS PAIR seat-model, previous-fail`。两单运行 `node tools/check-dispatch.mjs --strict D:/tmp/b06-m1/dispatch-first.md D:/tmp/b06-m1/dispatch-second.md`，均为 `five-lines=11`、`scope BATCH=B06 SEQ=708-739,1030,1031,1066,1070 MUTATE=1 条`、`method-words=0`，退出 0。

`git --no-pager diff --no-index --no-ext-diff --no-textconv --unified=1 -- D:/tmp/b06-m1/dispatch-first.md D:/tmp/b06-m1/dispatch-second.md` → `exit 1`，两处允许差异。实际输出：

```diff
diff --git a/D:/tmp/b06-m1/dispatch-first.md b/D:/tmp/b06-m1/dispatch-second.md
index 79bad15..06f3a67 100644
--- a/D:/tmp/b06-m1/dispatch-first.md
+++ b/D:/tmp/b06-m1/dispatch-second.md
@@ -18,3 +18,3 @@
 
-- 席别与模型：一审（独立会话，Codeg 助手列表顺序席）
+- 席别与模型：二审（独立会话，gpt-6.1-sol / ultra）
 - 本轮允许写下表中与「席别与模型」同席的唯一报告路径。二审可读表中一审报告。
@@ -50,3 +50,3 @@ B06 M1 候选为当前仓库的 `src/**`、`tests/**`、`artifacts/B06/fill.json
 
-无。本席不读取先前审核结论。
+见 `artifacts/B06/review/B06-m1-build-second-r9.md` §5。
 
```


## 5. 产品文件字节比对

**PASS。** 本轮开始和结束各以相同脚本逐文件计算路径及字节 SHA-256，包含未跟踪文件。运行 `python -B D:/tmp/b06-m1-workflow-second-r1-evidence/manifest.py <输出 JSON>`，两份清单位于 `D:/tmp/b06-m1/evidence-r/product-before-r2.json` 和 `D:/tmp/b06-m1/evidence-r2/product-after-r2.json`。实测：

```text
FILES=824 SRC=332 TESTS=492 SHA256=e9e28303d0871689a4de71623560342967a621c937b765a472eccb8f1296435d
REVIEW_MANIFEST_SAME=True
CODE_COUNT=0
```

`Get-FileHash` 前后复算，外置清单 SHA-256 为 `affd3ccbb64a505080417b1f7483c42bb035cb70783a73bd9a5375e6d9e16464`，派单头及工作流内派单头副本均为 `483ea84780ee5a64124359c4c5f6dc715ec2114c69cb4e5cb68352c05b01c868`。

## 6. 对照表锚点与命令

**PASS。** 下表给出终稿实际断言行，六条路径均已分别运行红、绿两侧。上轮报告的定位用于回看上轮候选，终稿定位以本表为准。终稿绝对路径锚点复核 `REPORT_ANCHORS=13 Q3_ASSERTION_PATHS=6`。

| Q3 | 终稿探针锚点 | 断言 |
|---|---|---|
| Q3-1 | `D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs:63` | :63–67，第二次创建、不同任务 ID、两项计数、新版字节 |
| Q3-2 | `D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs:70` | :70–73 后段，:111–114 前段，:42 和 :86 写盘并读回 |
| Q3-3 | `D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs:59` | :59–60 队列回执，:82–84 任务及两份文件字节 |
| Q3-4 | `D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs:72` | :55 准入，:72–74 创建与两项实际计数 |
| Q3-5 | `D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs:89` | :57 准入，:89–91 卡片与两条读面，实际字节见 :71–87 的 TAP 回执 |
| Q3-6 | `D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs:154` | :128–151 逐键归属与计数，:154–157 断言 |

Q3-1、Q3-3、Q3-4 的错误回执由候选服务以 `created:false` 返回，`reason` 作为实际回执一并记录。相关返回由 `src/server/download/admission.js:40` 和 `src/server/download/service.js:220` 产生，成功创建在 `src/server/download/service.js:232`。

## 7. 五项最高要求

**PASS。** 五项均按本轮工作流交付面判定。

| 项 | 结论及证据 |
|---|---|
| 1 功能完整 | PASS。六个诊断行全部关联至可执行探针，GM-207 的两段独立出结果。上轮派发互斥已解除，二审可拿到一审报告并按清单 :12 对照。第 2、3 节保留本席实跑证据。 |
| 2 模块化 | PASS。模板与头部提供文本，`render-dispatch.mjs:18` 至 :43 的报告派生、写出与核对共同服务两单，移除派单生成即失去这些输出。Q3-6 装配、AST 读者定位、逐键断言共同服务两个指定公开键的归属，移除该用例即失去全部输出。六探针各服务一格，通过 `_probe-lib.mjs:9` 调用候选导出的工厂、夹具和仓储接口，离开 UI 实跑。AST 的作用域与取证结果都保存在单次遍历内，未有新增 `extends` 或模块级状态持有者。被审 .mjs 最大 6,544 B，产品代码超限 0。 |
| 3 禁止补丁套补丁 | PASS。派单直接从同一模板派生，探针在原文件内按各自业务入口取证。Q3-6 用局部绑定归属替换名字正则，产品字节证明见第 5 节。 |
| 4 禁止给不存在的东西加判定、校验 | PASS。`REPO` 导出已删除。当前 `_probe-lib.mjs` 的 `ROOT` 由 Q3-6 读取，`load` 供六条使用，`md5` 供 Q3-2 使用，`until` 供 Q3-1/3/4/5 使用，`seedPWork` 供 Q3-1/3 使用。Q3-6 真实读者控制通过，错对象及遮蔽控制仍红。 |
| 5 必须留下良好的修改空间 | PASS。判据正文只在共用清单。六个探针文件首行给出处，各执行自身断言。轮次、报告路径与首末行由席位项统一派生。模板任意正文漂移由渲染结果逐字比对阻断，第 4 节实测差异限两类。 |

工程结构核查附证。需求包 `核查R275.py --zip` 退出 0、`PASS_PACKAGE_CHECKS_ONLY`。四校验器实跑末行分别为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B06`、`PASS ZERO-READER keys=1334`。

## 改动清单

| 文件与位置 | 改前复现 | 改后复跑 |
|---|---|---|
| `D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs:36`、:86、:154 | 实跑真实读者控制 0、错对象控制 1。再给错对象树的临时 JS 增加无关参数遮蔽、注释与对调的局部 `domain`，两个键被误报为生产读者（3、2），假绿 `exit 0`。原始 `before-control-shadow-and-comment.tap.txt`。 | [选择] 复用现有 Babel 解析器，沿已知工厂和 JS 作用域追到实际接收者。同样夹具的两个生产读者归零，`exit 1`。原始 `after-control-shadow-and-comment.tap.txt`。真实读者仍 `exit 0`，错对象及 r9 仍 `exit 1`。 |
| `D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs:10`、:42、:86 | 在旧后段夹具读盘位置临时加存在断言。工作树 `exit 1`，`Q3-2 requires an actual old file`，1 pass / 1 fail。原始 `before-q3-2-file-premise.tap.txt`。 | 两段写入各自临时图库并读取实际文件字节用于摘要，工作树 `exit 0`、2 pass / 0 fail。r9 后段保有目标红，前段等键共享绿。 |
| `D:/tmp/b06-m1/dispatch-body.template.md:4`、:10 与 `D:/tmp/b06-m1/render-dispatch.mjs:18`、:27、:37 | 原始 diff 在第 20 行出现轮次、写入路径与首末行差异，原 `--check` 仍 `PASS PAIR`。给两份普通核法正文分别塞入 `r15`／`r10`，原检查将该行归为 `ROUND`，仍 `exit 0`。原模板 §1 仅指向清单，清单 I1 反指该节却无候选清单。 | [选择] 两单共用写入路由，席位只选对应行。§1 明确候选、r9 差异基线与 P 改动申报。用对应轮次污染同一普通正文行，检查报 `dispatch-first.md:37`、`dispatch-second.md:37` 并 `TAMPER_EXIT=1`。恢复后 `PASS PAIR`。终稿原始 diff 见第 4 节。 |
| `D:/tmp/b06-m1/dispatch-body.template.md:4`、:14、:30 与 `D:/tmp/b06-m1/render-dispatch.mjs:8` | 复核上一轮的互斥要求已删除。但旧产物的二审「上轮 FAIL」位指向尚未产生的一审 r15，当场检查一审目标文件不存在，实际 r9 FAIL 报告存在。 | 一审 §5 标明无历史输入，二审 §5 引用已存在的上一轮二审 FAIL §5。二审读取一审报告的权限留在共用路由，实际根因对照义务由清单 :12 承载。 |
| `D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs:1` 及 Q3-2 至 Q3-5 探针首行 | `rg '^// 判据'` 查到五个文件各自复述清单判据。Q3-1 还有两次加载未使用的工厂。 | 六个探针首行统一定位到各自清单条目，删除两次未使用的加载。最终六探针红绿结果见第 2 节。 |

本轮保留了此前已完成的 `REPO` 导出删除，并独立验证调用方。两份派生单由渲染器生成，模板和渲染器均在原路径修订。

## 剩余风险

- Q3-6 的自动归属围绕当前两个已知工厂、下载接线和测试夹具，覆盖实测的静态读取形态。未来若读者经动态键、重新赋值或跨函数参数传递，应在审核报告中补上该消费链的直接证据。
- 旧整改报告中的探针行号对应旧候选。终稿新增锚点以第 6 节为准。
- 本轮复跑范围为六条工作流探针、受控对照及工程结构校验。施工全量测试与 36 行施工验收由主控另案组织。

## 下一步建议

主控可采用修订后的共用模板和第 4 节的派单比对证据推进施工全量审核。锁定施工候选后，先跑一审，再把一审报告交给二审作跨席归因对照，按清单保留六格的命令、实际回执与逐 seq 证据。

B06_M1_WORKFLOW_SECOND_R2: PASS 7 / FAIL 0
