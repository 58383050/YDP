# B06 M1 漏检诊断（r1）

取证时点为二审 r9 的候选锚点。编号对应二审 r9 的六条 FAIL。23:58 的 P 整改仅用于隔离后续改动。

## Q1 归属

计数取二审 r9 §3、§5（`artifacts/B06/review/B06-m1-build-second-r9.md:187,192,194,201–202,232–233,259–261`）：五个 seq 与一个独立公开面阻断。第 6 项含两个返回键，只占一个 FAIL。702、696 是联动指针。以下简称二审 r7/r8/r9、一审 r13/r14，文件均在本报告同目录。候选源码行号来自对应 `D:/tmp/b06-second-rN/isolated/`，取证命令与输出见末节。

| 编号 | 归属及字节依据 | 前轮是否判过同一格 |
|---|---|---|
| 1 · 721（GM-141） | **早就存在**。r7→r8→r9 `download/service.js:59–65,81–83,203` 与 `download/admission.js:40` 字节未变，均不在 r8→r9 差异集。三轮的已完成分支实跑均在 P 同页无键新版本准入后返回 `local_complete`，只有旧文件。 | 二审 r7:179、r8:172 和一审 r14:116 判过 721；一审 r13:123 列该行锚点和通过用例。已测格是已有原文件跳过；这组同路径无键换版未判为 FAIL。一审 r14:209–212 只记录了历史有键／当前无键的 Y/D 观察格。 |
| 2 · 726（GM-207） | **早就存在**。选档确在差异集内：r8 `waterfall/repository.js:63–78` 全无键时取本卡首行；r9 `:65–92` 改取本卡已有摘要构成身份，再选在盘行。r7、r8 都与 r9 一样把已准入新版本的卡报 `downloaded` 并供应旧图；这项归属由改前复跑确定。 | 二审 r7:31–32,223 已抓到 D/Y 等键共享分裂；一审 r13:150,228,230 已抓到 P 无键、他站同摘要仍报 `deleted`；一审 r14:121,207–212 判了等键和部分无键形态。这些与「P 前后两版均无键、旧内容在盘」是不同输入格。 |
| 3 · 728（GM-279） | **早就存在**。`download/service.js:201–202`、`download/repository.js:58–71`、`download/version-identity.js:11–19` 三轮字节相同；无键在办复用路径不在差异集。虽然 `download/writer.js`、`library/content-key.js` 在差异集，三轮都在旧任务尚未写完时复用任务 1（`task_exists`）。 | 二审 r7:24–25,186、r8:24–25,179 与一审 r14:123,163 判了等键去重或有键异版另建。一审 r13:368,384 判了写盘摘要算法分叉。r13 留有 `probe-p-inflight.mjs`，本轮输入格在探针中可见，r13 报告没有将其定为 FAIL。 |
| 4 · 735（GM-287） | **早就存在**。`download/service.js:81–97,203` 和 `download/admission.js:40` 同 721，关键无键分支字节未变；r7、r8 已经用在盘旧版短路新版，未建任务，只有 1 个文件。 | 二审 r7:193、r8:186 和一审 r14:130 判过 735 跳过／不复制，一审 r13:137 列锚点与通过用例。r13 的 `probe-reach.mjs:53–81` 已构造同类反例并打印回执，r13 报告未将其判为 FAIL。 |
| 5 · 736（GM-299） | **早就存在**。`waterfall/repository.js` 选档与调用处在实际差异集。r8 `:69–78,146–176` 与 r9 `:70–92,136–167` 走法不同，三个锚点实跑均显示卡片 `downloaded/present=1/owned=1`、预览读出旧版 1800×800、定位仍给旧文件。 | 一审 r13:151–152,224–230 已判无键路径错取旧行的另一格（旧行已删、新文件在盘）；二审 r8:32–34 已判 696 同键重复行定位；一审 r14:203–212 判了 P 外删重下以及有键／混键两版。本项同格是无键旧版仍在盘且新版本已确认，早轮未判 FAIL。 |
| 6 · 公开面（`recovery` / `stop`） | **早就存在**。`download/domain.js:65 stop: service.stop` 三轮同 SHA，`waterfall/domain.js` 整体在 r8→r9 差异集，但顶层 `recovery,` 一直在（r7/r8:57，r9:71）。生产装配未消费这两个返回键，三个快照保留相同测试消费入口。 | 一审 r13:402、r14:325,342 已判并复核顶层 `admittedPagesOf` 的相邻格；两个目标键未单列。二审 r8 的模块表给域工厂标调用关系，至 r9:56,64,233 才把这两项作为一个公开面 FAIL 记入。 |

## Q2 漏检原因

四份派单正文逐项对照。一审 r13 §2（`D:/tmp/task-b06-r13.md:20–28`）与 r14 §2（`D:/tmp/body-b06-review-r14.md:32–40`）八项逐字相同。二审 r8/r9 的必审面实际在各自 §1，§2 另载归并和对照要求。r8 §1.4–6 已分别列同路径异内容、旧版兜底读面和零调用公开面（`D:/tmp/task-b06-sr8.md:18–20,26–30`）。r9 §1.4–6 新添摘要算法唯一、有无键输入同源、仅测试消费的 domain 出口和页身份编码唯一，§1.5 的回跑集合纳入 r8/r13 探针（`D:/tmp/body-b06-sr9.md:30–32,39–43`）。因此须分开核对同一判题是否列出、反例输入是否具体、实测结果有无进入结论。

| 编号 | 本应覆盖的轮次与漏检类 | 可核对的取证断点 |
|---|---|---|
| 1 · 721 | **③ 输入面维度缺；② 探针无失败断言；⑥ 实测回执未进入逐 seq 结论。** 二审 r8 的同路径异内容已列入判据（派单 §1.4）。一审 r13/r14 的逐行条款和 I4（派单 `:21,25`／`:33,37`）可以覆盖准入新版本后再次点下载。 | r8 功能报告 `:25` 所用 `same-path.mjs:11–17` 给 Y 注入异摘要。r13 `probe-reach.mjs:53–81` 造了 P 双无键换版，末尾只有 `assert.ok(true)`；r9 回跑存档 `r13-probes.tap.txt:58–60` 同时给出 `local_complete` 和 TAP `ok`。r13 报告 `:123,153` 未将该反例入账。r14 实跑的 P3 先删旧文件且无第二版本准入（`probe-r14.mjs:70,77–94`），P7 是历史有键／当前无键（报告 `:205,209–212`），两格均缺双无键同路径旧版在盘。 |
| 2 · 726 | **③ 输入面维度缺；⑥ GM-207 后半义务没有单独转成结果。** 二审 r8 的 F6／A3／B2／R4-1／K1 和 K4（派单 §1.4–5）及一审 r13/r14 I4 都可跨写入、共享状态与读面核对版本。 | `GM_F08.json:1` 的 GM-207 同时有「内容完全一致则共享」和「不同版本分别管理」。r7:31、r13:150,228,230、r14:121,207–212 的 726 结论主要验证前段或混合键形态；r14 P2 两版均有键，P1 只设一个版本行（`probe-r14.mjs:21–38,41–54`）。r13 `probe-reach.mjs:53–81` 已带出双无键下 `state:downloaded`，其输出未作为 GM-207 后段证据归入 r13 的 726 结论。 |
| 3 · 728 | **③ 输入面维度缺；② 已有反例缺断言；⑥ 内容摘要证据和同版判定合看。** 二审 r8 的 R4-1／K1（派单 §1.4）有旧版与新版建项，一审 r13/r14 的 I2、I4 和逐行证据要求也可覆盖无键在办。 | r7:25、r8:25 的 `version-in-flight.mjs:11–15` 用 Y 的两个非空键。r13 的 `probe-p-inflight.mjs:42–47,75–88` 两版键均空，只打印；r9 回跑存档 `r13-probes.tap.txt:37–39` 输出 `secondCreated:false` 仍为 `ok`。r13 `:130,368,384` 的 728 证据分别是既有用例与写盘双算法。r14 `:123,163,188–193,326,345` 取队列基例、异键探针、摘要工厂及函数调用点；没有一条断言旧无键任务仍在办时新版必须获得独立任务。 |
| 4 · 735 | **③ 输入面维度缺；②／⑥ 同 721，打印的回执缺失败断言及逐行归档。** 二审 r8 派单 §1.4 明写异内容须建项，一审 r13/r14 §2 的逐行与 I4 要求也适用。 | 二审 r7:193、r8:186 和一审 r14:130 的完成／不复制证据未把已有文件是否属于已准入新版作为前提。r13 `probe-reach.mjs:53–81` 先确认存在第二版本行，再得到 `local_complete`，没有对 `created` 或文件数下断言；r13:137,153 未登记该反例。r14:205 的同路径重下以外删为前提，旧文件在盘触发跳过的条件因此没有进入探针。 |
| 5 · 736 | **③ 输入面维度缺；⑥ 用输出同源与同路径代替当前版归属。** 二审 r8 派单 §1.5 要求旧版兜底、下载态与预览同源；一审 r13/r14 I3/I4 应把准入版本事实与未改写端、本地读端对账。 | r8 `old-only-checked.mjs:18–33` 注入两版不同 Y 键；其 `deleted-preview.mjs:23–35` 是单条缺失文件。r13:151–152,226–230 的反例以旧行缺失、新文件已存在为前提。r14:195,203–212,323,340 证明选择点统一和在盘优先，P1/P3/P7 分别覆盖行次序、外删重下、混键。r13 `probe-p-inflight.mjs:71–88` 已打印预览与定位字段；补上实际字节断言的三轮复跑显示，卡片、预览与定位可以一致地指向旧图。 |
| 6 · 公开面 | **① 判据粒度缺；④ 公开面子项集中复核已修的键；⑥ 工厂 import 数与属性名统计未归因给返回对象。** 二审 r8 派单 §1.6 已有「零调用公开面」，一审 r13/r14 §2.8 也有相同要求。当轮 r13:402 已实际采用生产读者口径查 `admittedPagesOf`，r9 §1.6 才把「含仅测试消费的 domain 出口」写进必审面。 | 二审 r8:60,81 给工厂级调用者，`:206` 其余依据为零读者 gate；一审 r13:402,457 和 r14:325,342 明确追过 `admittedPagesOf`。r14:348 又记录机检无法归因返回键，仍没有这两个实际返回键的逐键生产消费核查。`verify-readers.mjs:268–302` 按属性名汇总，别的对象读 `.recovery` 或 `.stop` 会进入同一计数。r9:64,233 单独追了返回键。这里的 ④ 限于该子项的证据覆盖。 |

两支 r13 探针的文件时间为 2026-11-24 21:37:54、21:39:26，早于 r9。可核对的 `ok` 与异常打印来自 r9 保存的回跑实录。r13 报告能证明是否入判，现有材料不足以确认 r13 当时是否执行并阅读了这两条输出。四份派单均要求全量，r13/r14 报告都记录自跑。未见足以将任何一项归为 ⑤ 沿用上轮结论的证据。

## Q3 交付物落点

| 编号 | 交付物与可定位缺口 |
|---|---|
| 1 · 721 | **派单判据面／探针。** 二审 r8 `D:/tmp/task-b06-sr8.md:18` 的「新旧两版」在 `D:/tmp/b06-second-r8/same-path.mjs:11–17` 落成两个非空键。一审 r13/r14 派单 §2 条目 1、5 未单列 P 前后无键而旧原图仍在盘的格。`D:/tmp/r13/probe-reach.mjs:71–81` 只打印 `local_complete`，一审 r13 §2.1 的 721 行只有既有用例计数。缺口落在反例断言与逐 seq 判定的交接处。 |
| 2 · 726 | **共用清单应承载的义务拆分，当前落在派单正文／功能及联动报告。** `D:/tmp/task-b06-sr8.md:18–19`、`D:/tmp/body-b06-review-r14.md:37` 把内容键、跨站共享和读面列在一起，实际 `r14 §2.1 L121` 的 726 只记共享。一审 r13 §2.1 L150、§2.5 L228 也只把 726 异常归到共享。`PLAYBOOK.md:219` 逐段指出 GM-207 的「共享」及「版本分别管理」；本轮没有一条独立验收格把后段连到 P 双无键和旧档状态。 |
| 3 · 728 | **在办探针／证据归并步骤。** `D:/tmp/b06-second-r8/version-in-flight.mjs:11–15` 是异键在办，`D:/tmp/r13/probe-p-inflight.mjs:42–47,75–88` 是双无键在办且无新任务断言。r13 §2.7 L384、r14 §2.4 L188–193 和 §2.7 L326 保存的是摘要算法实证。双无键的队列回执缺对应的 I2/I4 判定记录。 |
| 4 · 735 | **本地完成探针／功能报告。** `D:/tmp/r13/probe-reach.mjs:53–81` 与一审 r13 §2.1 L137 之间缺「已准入双无键新版→第二次请求→实际任务数与在盘文件数」的断言及判定记录。`D:/tmp/b06-r14/probe-r14.mjs:77–94` 所承载的是删除后回原路径，未保有旧图仍在盘的前提。 |
| 5 · 736 | **I3/I4 联动步骤／读端探针。** `D:/tmp/body-b06-review-r14.md:36–37` 要求未改动处对账；实际 r14 §2.4 L191–195、§2.5 L203–214 对齐的是路径、状态和调用点。`D:/tmp/b06-r14/probe-r14.mjs:21–38,58–96` 的 P1/P3 无「准入已确认新版而本地只有旧原图」一格。缺口在版本事实到文件字节的对账，涉及卡片、预览、定位三个消费者。 |
| 6 · 公开面 | **派单结构段／模块消费复核／机检覆盖边界。** r8 派单 §1.6、一审 r13/r14 的派单 §2.8 用「零调用」总项。r8 §2 模块表 L60、L81 的证据单位是工厂，一审 r14 §2.7 L325 把反证落在已修的顶层 `admittedPagesOf`。两处均缺现存 `recovery` / `stop` 的对象级使用证据。`D:/tmp/b06-second-r8/structure.py:15–24` 只打印模块的 import 方和测试数量；`tools/verify-readers.mjs:10–18,268–302` 按同名属性计数。r8、r9 同候选复跑都未产出这两个返回键的 `TEST_ONLY` 或 `ZERO_READER`，机检结果与人工逐键核查的证据面不同。 |

共同落点是 `PLAYBOOK.md` §3.5（L140–146、L152）规定的「两审共用必审项、义务表和反例」未落成独立文件，本任务实际由四份派单正文承载。一审两份 §2 同文，和二审 r8/r9 的必审面仍有上述差异。`tools/check-dispatch.mjs:77–118` 核对五项原文，严格模式另核范围块和改法词。这些检查不提供两审必审面同源或逐义务反例齐全的证据。`tools/mk-review-dispatch.mjs:99–120` 的共用判法面指向清单和方案指纹，可用于定位模板职责。现有四份派单正文没有证据表明经该模板生成。流程证据落在 §3.5 的派单后比对与审核中的逐格判定，归属路径以上表所列实际产物为准。

## 核对记录

**候选验证及字节差异。** `python -X utf8 -B D:/tmp/b06-m1-miss-r1/replay.py`（完整输出 `D:/tmp/b06-m1-miss-r1/replay.out.txt`）。脚本以候选清单核 `isolated/` 中每件 `src/` 与 `tests/` 文件的 SHA-256，再运行探针。r8→r9 是同口径二审候选之间的净字节差，包含中间 N、O 施工。O 的写入记录另见一审 r14 §1.3（`B06-m1-build-first-r14.md:57–78`）。O 前的一审 r13 指纹保存于 `D:/tmp/r13/fingerprint-end.txt`，按路径核对 `download/{service,admission,version-identity,repository,domain}.js` 的 16 位哈希前缀与 r9 一致，`waterfall/repository.js` 和 `waterfall/domain.js` 的 `f40e6071a769549b`／`0765e959f2b60fbe` 与 r9 的 `72afb34d9a7ad03e`／`6c6805ea60529536` 不同，`download/writer.js` 与 `library/content-key.js` 的前缀也不同。r13 `iso4` 的仓储模块实测 SHA 开头为 `8b12e3e66d7b398d`，与该轮报告指纹不同，因此复跑使用有完整字节校验的二审副本。上述 9 个源码在一审 r14 `isolated2/` 和 r9 的完整哈希均一致。后发 P 报告的 mtime 为 23:58:46，仅用 `report-b06-m1-fix-p.md:1,11–12,19–23` 隔离后续修改。

```text
r7 manifest=810 sha=6c56430ac110d7fad336d556a3c5a2eb433cc13639a43df1ed0a5bee87bc0ccb start=end:True isolated_src_tests=808 mismatch=[]
r8 manifest=813 sha=cda2dc654a10f75012437d9ce0ace6e6c8999de821fbabf5a4a8f96d47d8de3f start=end:True isolated_src_tests=811 mismatch=[]
r9 manifest=822 sha=540ad964687451416751324fd3acb7ae0e79fad7b0008a3b1f5ceefb519942b9 start=end:True isolated_src_tests=820 mismatch=[]
DELTA r7->r8 (6)
DELTA r8->r9 (18)
```

r8→r9 的 18 件为 7 源码、9 用例、2 账目。源码路径在 `replay.out.txt`，涉及本诊断的行差见 `D:/tmp/b06-m1-miss-r1/repository.r8-r9.diff`、`domain.r8-r9.diff`。r8→r9 中 `download/service.js`、`download/admission.js`、`download/repository.js`、`download/version-identity.js`、`download/domain.js`、`platform/works/admission.js` 与 `preview/hd.js` SHA 均不变。用 `rg -n '^    (recovery,|stop: service\.stop,)$'` 核候选返回行，实际为 r7/r8 `waterfall/domain.js:57`、r9 `:71`，三轮 `download/domain.js:65`。

**复跑回执与读端。** `replay.py` 按候选重定向二审 r9 的 `keyless-version-admitted.mjs`、`keyless-version-inflight.mjs`，只加卡片与定位输出，取件由夹具返回本地生成字节。六条子命令为 `node --test --test-reporter=tap D:/tmp/b06-m1-miss-r1/r<N>-<case>.mjs`（`N=7,8,9`，`case=admitted,inflight`），每条 `EXIT=1`，`# tests 1 / # pass 0 / # fail 1`。每轮在两个探针都读到同一旧图，以下原始输出在三个版本一致（`r<N>-<case>.tap.txt`，各 L2–5,14–21）。

```text
# VERSION_ADMISSION={"result":"versioned","workId":1,"workSourceId":1,"versionIds":[2]}
# REACH {"second":"local_complete","files":["画师甲/910 p0 画师甲.jpg present=1"],"onDisk":["910 p0 画师甲.jpg"],"versions":2,"state":"downloaded","relPath":"画师甲/910 p0 画师甲.jpg"}
# KEYLESS_INFLIGHT={"first":1,"second":1,"reason":"task_exists","created":false}
# READ_CARD={"state":"downloaded","present":1,"owned":1,"reveal":{"workId":1,"relPath":"画师甲/910 p0 画师甲.jpg"}}
# KEYLESS_CURRENT={"currentResolution":"2000x900","previewResolution":"1800x800","previewIsOld":true,"previewIsCurrent":false,"taskCount":1}
```

**公开面与机检。** 从 `D:/tmp/b06-second-r9/isolated` 跑 `rg -n '\.recovery\b|domain\.stop\(' src tests`，目标对象命中如下。`src/web/dashboard/task-state.js:125,127,132` 的同名 `.recovery` 在 `chain` 上。生产 `recoveryOf` 是 `src/server/waterfall/domain.js:58` 的工厂内部注入，生产 `stop` 同名读点之一是 `src/server/download/service.js:230` 的 `runner.stop`。组合根 `src/server/main.js:188,192,220–242,335–357`、下载装配 `src/server/wiring/download-domain.js:3–24`、HTTP `src/server/http/routes.js:53,63,104,115` 与 `src/server/waterfall/routes.js:22–23,95,114` 给出域对象流向，目标键的测试消费从下列锚点追溯。

```text
tests\integration\waterfall\_waterfall-fixture.js:102:    recovery: domain.recovery,
tests\unit\waterfall\756-recovery-fact-boundary.test.js:20:  assert.equal(env.domain.recovery.recoveryOf(workId), true, '补回不依赖本地文件选择');
tests\integration\download\1066-pixiv-unknown-size.test.js:107:    domain.stop();
```

`node D:/tmp/b06-second-r8/isolated/tools/verify-readers.mjs` 和 `node D:/tmp/b06-second-r9/isolated/tools/verify-readers.mjs` 均 exit 0，分别输出 `判定：ZERO_READER 0 / TEST_ONLY 95 / 通过 1236`、`PASS ZERO-READER keys=1331` 与 `判定：ZERO_READER 0 / TEST_ONLY 95 / 通过 1238`、`PASS ZERO-READER keys=1333`。用 `rg -n 'createWaterfallDomain\.recovery|createDownloadDomain\.stop'` 查两个完整输出（`readers-r8.txt`／`readers-r9.txt`），均 exit 1、无匹配。

B06_M1_MISS_DIAGNOSIS_R1: MISSED 6 / INTRODUCED 0 / UNDECIDABLE 0
