FIRST_REVIEW_FULL: PASS/7

# B06 M1 工作流改动一审（全量，r1）

被审对象＝判据面交付物（共用清单、派生两单、模板、渲染器、六条探针）。整改自述不算证据，全部自跑。

## 派单越界检查

对 `D:/tmp/b06-m1/dispatch-first.md`（本席被审派生单）逐项作答：

1. **是缺陷还是操作指令**：派单给「判据载体＋核法＋输出纪律」，是审核任务单，无「先做 A 再做 B」施工顺序。→ 无越界。
2. **有没有预下合规结论**：无「已合规／必然 PASS」断言，且明令「不得以历史 PASS 或作者自述免验」。→ 无越界。
3. **引用区是否规范**：§1 只引清单路径 `D:/tmp/b06-m1-checklist.md`，不复制条目正文当指令；五项头为 AGENTS.md 强制判据头。→ 无越界。
4. **范围块是否自洽**：`BATCH=B06`／`SEQ=708-739,1030,1031,1066,1070`／`MUTATE=artifacts/B06/review/**` 齐全，与被审对象批次一致。→ 无越界。

`派单越界检查：无`

## 1 对齐：诊断 Q3 六行 ↔ 清单条目

逐行映射（诊断 `B06-m1-miss-diagnosis-r1.md` §Q3 六行 ↔ 清单 `D:/tmp/b06-m1-checklist.md` §2）：

| 诊断 Q3 行 | 清单条目 | 映射 |
|---|---|---|
| 行 1 · 721（GM-141） | `Q3-1 · 诊断行 1 · seq 721（GM-141）` | 一一对应 |
| 行 2 · 726（GM-207） | `Q3-2 · 诊断行 2 · seq 726（GM-207）` | 一一对应 |
| 行 3 · 728（GM-279） | `Q3-3 · 诊断行 3 · seq 728（GM-279）` | 一一对应 |
| 行 4 · 735（GM-287） | `Q3-4 · 诊断行 4 · seq 735（GM-287）` | 一一对应 |
| 行 5 · 736（GM-299） | `Q3-5 · 诊断行 5 · seq 736（GM-299）` | 一一对应 |
| 行 6 · 公开面（`recovery`/`stop`） | `Q3-6 · 诊断行 6 · 公开面` | 一一对应 |

- 清单 §2 `### Q3-` 计数＝6，诊断 Q3 行计数＝6，无漏行、无 Q3 未要求的第七格（清单 §5 覆盖声明自证，实测复核一致）。
- 结论：**PASS**。六行全映射，无漏无多。

## 2 探针可造红（自跑）

六条探针自跑，红侧默认根＝`D:/tmp/b06-second-r9/isolated`（r9 未修候选），绿侧 `B06_PROBE_ROOT=D:/program files/tools/codeg-YDP`（工作树含 P 整改）。命令＝`node --test --test-reporter=tap <探针>`。

| 探针 | 红（r9 根） | 绿（工作树） |
|---|---|---|
| q3-1-721-same-path-keyless | `# tests 1 / # pass 0 / # fail 1`，EXIT=1 | `# tests 1 / # pass 1 / # fail 0`，EXIT=0 |
| q3-2-726-gm207-version-obligations | `# tests 2 / # pass 1 / # fail 1`，EXIT=1 | `# tests 2 / # pass 2 / # fail 0`，EXIT=0 |
| q3-3-728-inflight-keyless | `# tests 1 / # pass 0 / # fail 1`，EXIT=1 | `# tests 1 / # pass 1 / # fail 0`，EXIT=0 |
| q3-4-735-local-complete-counts | `# tests 1 / # pass 0 / # fail 1`，EXIT=1 | `# tests 1 / # pass 1 / # fail 0`，EXIT=0 |
| q3-5-736-read-end-bytes | `# tests 1 / # pass 0 / # fail 1`，EXIT=1 | `# tests 1 / # pass 1 / # fail 0`，EXIT=0 |
| q3-6-public-surface-recovery-stop | `# tests 1 / # pass 0 / # fail 1`，EXIT=1 | `# tests 1 / # pass 1 / # fail 0`，EXIT=0 |

- 全套一次跑：红 `# tests 7 / # pass 1 / # fail 6`（EXIT=1）；绿 `# tests 7 / # pass 7 / # fail 0`（EXIT=0）。与报告 §3 及 `out-r9-all.tap.txt`／`out-green-all.tap.txt` 一致。
- 红侧关键回执（自跑，与报告 §1 逐字一致）：`Q3_1 second.created:false,reason:local_complete`；`Q3_2A card.downloadState:downloaded`；`Q3_3 second.reason:task_exists`；`Q3_4 second.reason:local_complete,taskCount:1`；`Q3_5 previewBytes 等于 v1`；`Q3_6 两键 verdict:TEST_ONLY/ZERO_READER,prodReaders:0`。
- 结论：**PASS**。六条均可造红（红侧全 FAIL），且可转绿（绿侧全 PASS），无写死、无造不出反例。

## 3 清单可判性

清单 §1 规定每条固定四栏「判什么／反例怎么造／什么算红／探针与命令」。逐条核对六条：

| 条目 | 判什么 | 反例怎么造 | 什么算红 | 探针与命令 |
|---|---|---|---|---|
| Q3-1 | 有（旧原图在盘不得把同路径无键新版判 local_complete，须建独立任务落新版字节） | 有（播种 P 单页、v1 完成、追加 v2、切字节、二次请求、读任务数/文件数/字节） | 有（`second.created!==true` 等六项） | 有（探针路径＋红绿两命令） |
| Q3-2 | 有（GM-207 前后两段义务分别判） | 有（后段 P 双无键换版；前段 Y/P 等键跨站） | 有（后段/前段各自断言） | 有 |
| Q3-3 | 有（在办旧无键任务不得把新版并入 task_exists） | 有（transfer 两段 promise 卡住首任务、追加 v2、二次请求） | 有（`second.created!==true` 等） | 有 |
| Q3-4 | 有（已准入双无键新版后第二次请求须可数：任务数 2、在盘 2） | 有（`admitSourceRecord` 准入 v1/v2、二次请求、读计数） | 有（`taskCount!==2` 等） | 有 |
| Q3-5 | 有（三消费者同源，不得把 v1 字节当当前版） | 有（下载 v1、准入 v2 不下载、读卡片/预览/定位并实际读字节） | 有（`card.downloadState==='downloaded'` 等） | 有 |
| Q3-6 | 有（生产域返回对象不得携带 TEST_ONLY/ZERO_READER 键，逐键对象级核） | 有（装配两域、读返回键、搜 src/server 与 tests 对象级读者） | 有（键在且 prodReaders=0 即红） | 有 |

- 每条四栏齐全，「判什么／怎么造出反例／什么算红」三项无缺；§3 八条 R14 为照抄保留项，同样带判法。
- 结论：**PASS**。六条均可判，无缺项。

## 4 单一表示：两单只引用清单

- 两单 §1 均只写「唯一判据载体：`D:/tmp/b06-m1-checklist.md`」，不复制条目正文；§4 明令「不新建第二份清单、不把清单条目复制进报告后自行改写」。
- 逐节 diff（自写分段比对，非渲染器自证）：两单除白名单 `## 0 席位`、`## 4.1 免验前置`、`## 5 上轮 FAIL 清单` 外，**其余各节正文完全一致**，头部（五项判据＋标题）亦一致。输出：

```text
--- section diff (non-whitelist) ---
NO-DIFF outside whitelist
--- whitelist sections present ---
white: ## 0 席位
white: ## 4.1 免验前置
white: ## 5 上轮 FAIL 清单
--- head (before first ##) equal? ---
HEAD EQUAL
```

- 渲染器 `render-dispatch.mjs` 的机检亦输出 `PASS PAIR ... only-diff-sections=## 0 席位 | ## 4.1 免验前置 | ## 5 上轮 FAIL 清单`，与自跑 diff 一致。
- 结论：**PASS**。两单只引用清单路径，除席别/免验句/上轮 FAIL 外无多处差异。

## 5 无夹带：src/tests 字节未变

- 工作流交付物（清单、两单、模板、头、渲染器、探针、TAP 输出）全部落在 `D:/tmp/b06-m1/**` 与 `D:/tmp/b06-m1-checklist.md`；报告落在 `artifacts/B06/review/**`。
- mtime 取证：工作流交付物写入时点＝2026-11-25 0:29–0:36；`src/**`＋`tests/**` 全部文件最大 LastWriteTime＝**2026-11-24 23:52:58**，在工作流开始（0:29）之前。
- `0` 个 src/tests 文件在工作流开始后被修改：

```text
max LastWriteTime = 11/24/2026 23:52:58
files modified after workflow start (0:29 11/25): 0
```

- `git status --porcelain src tests` 显示的 234 项变动（含 `M`/`??`）均为 B06 M1 构建（P 整改）在途状态，其 mtime 全部早于工作流交付物，非本次工作流改动夹带。工作流未写任何 src/tests 字节。
- 结论：**PASS**。无夹带。

## 6 对照表与实物一致

- 报告 `report-b06-m1-fix-q.md` §1 每条「探针路径:行」逐一实测存在，且内容与报告描述一致：

| 引用 | 实测内容（节选） | 结论 |
|---|---|---|
| q3-1-...:68 | `assert.equal(second.created, true, '旧原图在盘不得把同路径无键新版判成 local_complete')` | 存在一致 |
| q3-1-...:72 | `assert.equal(secondBytes?.toString(), v2.toString(), ...)` | 存在一致 |
| q3-2-...:63,66,102,105 | `downloadState` 后段断言 / `reveal` 后段 / 前段共享 / 前段定位 | 存在一致 |
| q3-3-...:62,63,85,87 | `second.created` / 独立任务 id / 任务数 2 / 两文件字节 | 存在一致 |
| q3-4-...:58,75,77 | `secondAdmission.result==='versioned'` / `second.created` / `onDisk.length===2` | 存在一致 |
| q3-5-...:92,94 | `card.downloadState` / `reveal.relPath` | 存在一致 |
| q3-6-...:70 | `assert.equal(`（逐键 present=false 断言起始） | 存在一致 |

- 报告 §3 六条命令可跑（本席已逐条实跑，红绿结果见 §2）；TAP 输出 `out-r9-q3-{1..6}.tap.txt`、`out-green-q3-{1..6}-*.tap.txt` 均存在。
- 结论：**PASS**。对照表路径:行全部真实存在，命令可跑，输出与自跑一致。

## 7 五项最高要求表态

1. **功能完整**：判据面六条 Q3 全落地，且各有可运行证据（探针红/绿两侧自跑、`# tests/pass/fail` 实测）。**成立**。
2. **模块化**：清单（判据）／模板＋渲染器（生成）／派生单（引用）／探针（取证）职责分层；渲染器只渲染、探针只断言、清单只承载判据，依赖单向（两单→清单→探针）；无新增 `extends`；探针以 `B06_PROBE_ROOT` 环境变量注入根，无新增未登记全局可变状态。**成立**。
3. **禁止补丁套补丁**：本次是新建判据载体，不是对产品代码的覆写/旁路/兼容层；探针独立于产品测试。**成立**。
4. **禁止给不存在的东西加判定**：清单 §2 六条均有探针与判法；§3 八条明标为原 r14 派单照抄保留，有出处；无零调用公开面。**成立**。
5. **必须留下良好的修改空间**：判据单一载体（清单），派生单只引用不复制，改清单一处即同步两单；探针与判据分离，新增一条只需加一个清单条目＋一个探针文件。**成立**。

## 观察（非阻断，不改变结论）

- `git status --porcelain src tests` 有 234 项在途变动（B06 M1 构建 P 整改），与本次工作流交付无关；本席以 mtime 取证排除夹带，建议构建收口时按批次统一复核，不在本单阻断。

## 结论

七项必审全部 PASS，FAIL 0。派单越界检查为「无」。

B06_M1_WORKFLOW_FIRST_R1: PASS 7 / FAIL 0
