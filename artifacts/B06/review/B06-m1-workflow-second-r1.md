SECOND_REVIEW_FULL: FAIL/3

# B06 M1 工作流改动全量二审 r1

## 1. Q3 对齐

**PASS** · 诊断 §Q3 六行与共用清单 §2 的六个标题一一对应，义务见下表。清单 §3 的八条有独立的 r14 归属，未计作 Q3 新增格。

| 诊断行（`B06-m1-miss-diagnosis-r1.md:37–42`） | 清单条目（`D:/tmp/b06-m1-checklist.md`） | 对应义务 |
|---|---|---|
| 1 · 721 | `Q3-1`，L20 | 双无键旧原图在盘时，新版再次下载及逐 seq 回执 |
| 2 · 726 | `Q3-2`，L30 | GM-207 等内容共享与异版本分别管理各自结论 |
| 3 · 728 | `Q3-3`，L42 | 双无键旧任务仍在办，新版独立队列回执 |
| 4 · 735 | `Q3-4`，L52 | 准入双无键新版后第二次请求，任务及在盘文件计数 |
| 5 · 736 | `Q3-5`，L62 | 当前版与卡片、预览、定位的实际文件字节对账 |
| 6 · 公开面 | `Q3-6`，L72 | `recovery`、`stop` 分键追溯到对应域返回对象和生产消费 |

## 2. r9 探针复跑

**PASS** · 六条命令各自命中 r9 对应目标断言，§6 逐条对应命令参数。当前工作树同样六条命令共 7 个断言用例通过。

红侧清空 `B06_PROBE_ROOT`，由 `_probe-lib.mjs:7` 加载 `D:/tmp/b06-second-r9/isolated`。绿侧设置 `$env:B06_PROBE_ROOT='D:/program files/tools/codeg-YDP'`。命令为 `node --test --test-reporter=tap <探针绝对路径>`，每文件各跑一次。原始输出在 `D:/tmp/b06-m1-workflow-second-r1-evidence/{r9,green}-*.tap.txt`。

| 探针 | r9 退出码、TAP 汇总及实际末行 | r9 失败证据 | 当前工作树退出码、TAP 汇总及实际末行 |
|---|---|---|---|
| `Q3-1` | `exit 1` · `# pass 0 / # fail 1` · `# duration_ms 612.0748` | 两版本 `content_key:null`，第二次 `local_complete`，任务 1、文件 1、新版字节 `null` | `exit 0` · `# pass 1 / # fail 0` · `# duration_ms 567.1662` |
| `Q3-2` | `exit 1` · `# pass 1 / # fail 1` · `# duration_ms 676.9482` | 后段 `downloaded/present=1`，预览、定位均给 910 旧档。前段等键跨站 `ok 2` | `exit 0` · `# pass 2 / # fail 0` · `# duration_ms 666.8366` |
| `Q3-3` | `exit 1` · `# pass 0 / # fail 1` · `# duration_ms 332.8787` | `first:1`，第二次 `task_exists`、`created:false`、`id:1` | `exit 0` · `# pass 1 / # fail 0` · `# duration_ms 372.6491` |
| `Q3-4` | `exit 1` · `# pass 0 / # fail 1` · `# duration_ms 350.3484` | `versioned`、`versionIds:[2]`，二次请求 `local_complete`，任务 1、文件 1 | `exit 0` · `# pass 1 / # fail 0` · `# duration_ms 358.0555` |
| `Q3-5` | `exit 1` · `# pass 0 / # fail 1` · `# duration_ms 529.876` | `versioned`、卡片 `downloaded`，预览与定位双双读出 `q3-5-p-original-1800x800`，v2 为 `q3-5-p-original-2000x900` | `exit 0` · `# pass 1 / # fail 0` · `# duration_ms 547.3825` |
| `Q3-6` | `exit 1` · `# pass 0 / # fail 1` · `# duration_ms 821.4448` | `recovery`、`stop` 均 `present:true`、`prodReaders:0`、`TEST_ONLY/ZERO_READER`，测试命中各为 2、1 | `exit 0` · `# pass 1 / # fail 0` · `# duration_ms 821.5632` |

## 3. 清单可判性

**FAIL** · 六条均有三栏。Q3-6 的文字判据遇到确有生产读者的键时允许通过，条目所指命令仍报红，操作口径发生冲突。

| 逐条结论 | 判什么／怎么造／什么算红（`D:/tmp/b06-m1-checklist.md`） |
|---|---|
| `Q3-1` PASS | L22–24：双无键换版、旧图留盘后再次请求；旧任务短路、任务／文件数不等于 2 或次版字节错误即红。 |
| `Q3-2` PASS | L32–36：分别播种双无键换版与异站等键；逐段判卡片下载态、预览／定位路径，L37 要求分列结论。 |
| `Q3-3` PASS | L44–46：卡住旧 transfer 后换版请求；复用旧任务或放行后任务、文件、字节不符即红。 |
| `Q3-4` PASS | L54–56：旧版完成后用准入服务建双无键新版；任务数或在盘文件数不等于 2 即红。 |
| `Q3-5` PASS | L64–66：只下载旧版，准入新版后回读三端；卡片误报下载或预览／定位回读旧字节即红，当前版未下载时两读面应为空。 |
| `Q3-6` FAIL | L74–76：装配两域并逐键追生产读者，只有键在且生产读者为 0 才红。探针 L69–74 无条件断言 `row.present === false`。 |

受控复跑只改 `D:/tmp/b06-m1-workflow-second-r1-evidence/r9-reader-control` 内复制的 `main.js`，在 `server` 的 `close` 回调加入来自确切对象的 `download.stop()` 和 `waterfallDomain.recovery.recoveryOf(1)`。仅用探针读取该样本，服务未启动。设置 `B06_PROBE_ROOT` 指向此副本后复跑 §6 的 Q3-6 命令，两键均为 `present:true, prodReaders:1, verdict:"PRODUCTION_READER"`，仍得 `exit 1 / # pass 0 / # fail 1`，末行为 `# duration_ms 831.266`。原始输出 `q3-6-prod-reader-control.tap.txt`。

再将副本内两键的对象对调为 `download.recovery`、`waterfallDomain.stop`，两目标仍被打印为 `prodReaders:1, verdict:"PRODUCTION_READER"`。`q3-6-public-surface-recovery-stop.test.mjs:25–26,53–64` 将四个变量名并搜，最后只按键名汇总，无法区分两个对象的生产读者。原始输出 `q3-6-wrong-owner-control.tap.txt`。

## 4. 派生单单一表示

**FAIL** · 两单判据节均引用共用清单，`§2 核法` 的 L41 又复述 Q3-6 的逐键字段及排除口径。按派单列明的三类差异逐行核对，轮次、写入路径、首行、末行共四处额外差异。`render-dispatch.mjs:69–76` 豁免整个「席位」节，因此自检放过了这四处。

命令 `git --no-pager diff --no-index --no-ext-diff --no-textconv --unified=1 -- D:/tmp/b06-m1/dispatch-first.md D:/tmp/b06-m1/dispatch-second.md`，`exit 1`，完整差异如下。

```diff
diff --git a/D:/tmp/b06-m1/dispatch-first.md b/D:/tmp/b06-m1/dispatch-second.md
index c980564..602aab7 100644
--- a/D:/tmp/b06-m1/dispatch-first.md
+++ b/D:/tmp/b06-m1/dispatch-second.md
@@ -18,7 +18,7 @@
 
-- 席别与模型：一审（独立会话，Codeg 助手列表顺序席）
-- 轮次：r15
-- 允许写唯一交付物：`artifacts/B06/review/B06-m1-build-first-r15.md`
-- 报告首行固定：`FIRST_REVIEW_FULL: PASS/<n>`
-- 报告末行固定：`B06_M1_BUILD_REVIEW_FIRST_R15: PASS <n> / FAIL <n>`
+- 席别与模型：二审（独立会话，gpt-6.1-sol / ultra）
+- 轮次：r10
+- 允许写唯一交付物：`artifacts/B06/review/B06-m1-build-second-r10.md`
+- 报告首行固定：`SECOND_REVIEW_FULL: PASS/<n>`
+- 报告末行固定：`B06_M1_BUILD_REVIEW_SECOND_R10: PASS <n> / FAIL <n>`
 - 其余目录（`artifacts/`、`src/`、`tests/`、`ledger/`、`_intake/`、`sources/`）只读，不跑构建/测试/提交、不做 git 写操作。
@@ -58,3 +58,3 @@
 
-- 不得以主控自核或作者自证免验；作者自查结论、既有报告的结论段均不构成免验依据。
+- 不得以一审 PASS 免验；一审结论只说明「反例表在该席看来全绿」，不构成完备性凭证。
 
@@ -62,3 +62,3 @@
 
-无（首轮全量）。一审输入不含任何历史报告；上轮阻断清单属二审对象，不进一审输入。
+见 `artifacts/B06/review/B06-m1-build-first-r15.md`（被审对象，不是新判据）。
 
```

将头、模板、渲染器复制到 `D:/tmp/b06-m1-workflow-second-r1-evidence/render`，仅把渲染器的 `base` 改为该临时目录。`node …/render-dispatch.mjs` 返回 `PASS PAIR`，两份输出与被审实物 SHA-256 相同。`node tools/check-dispatch.mjs --strict <派生单>` 两侧均 `exit 0`，`five-lines=11`，范围块与改法词检查均通过。这两个自检验证了各自的判据集合。

## 5. 产品文件字节比对

**PASS** · 未发现工作流夹带。二审复跑前后分别对 `src/**`、`tests/**` 全量逐文件计算 SHA-256，824 项路径与字节一致。r9 至工作树的 29 项差异逐一追到 Q 开工前的 P 阶段记录。

- `python -B D:/tmp/b06-m1-workflow-second-r1-evidence/manifest.py <before.json 或 after.json>` 两次均输出 `FILES=824 SRC=332 TESTS=492 SHA256=e9e28303d0871689a4de71623560342967a621c937b765a472eccb8f1296435d`，清单 `REVIEW_MANIFEST_SAME=True`。
- r9 的 `candidate-end.json` 与隔离副本逐文件复算 `R9_SNAPSHOT_FILES=820 HASH_MISMATCH=0`。工作树比 r9 `R9_BYTES_SAME=795`，新增 4、变化 25、删除 0。`D:/tmp/b06fixp2.err:13328–13356` 的 P 阶段输出已覆盖这 29 个路径，纳秒时间戳 28 项吻合。余下一项为 `download/service.js`，P 删除自检恢复后保存的 `service.green-p.js` 及 `pre-del-hash.txt` 均和现值吻合。P 阶段摘存的 5 个文件哈希全部吻合。全树 `PRODUCT_LATEST=2026-11-24 23:52:58.816`，`PRODUCT_MTIME_AT_OR_AFTER_Q=0`（Q 启动 `2026-11-25 00:24:07`）。
- 限定路径的 `git status --porcelain=v1 --untracked-files=all -- src tests` 为 657 项（73 修改、1 删除、583 未跟踪），对照的是 Git 基线。Q 开工前没有同一时点的全量哈希，历史归属采用 r9 全量哈希、P 阶段路径和时间戳、P 阶段保存字节交叉取证。

## 6. 对照表锚点与命令

**PASS** · `report-b06-m1-fix-q.md:18–23` 六个 `探针路径:行` 均定位到断言，六个路径均按 §2 实际执行；§1 列出的其余断言范围与源码吻合。

| 报告行 | 实际路径与行 | 回读到的断言 |
|---|---|---|
| 18 | `D:/tmp/b06-m1/probes/q3-1-721-same-path-keyless.test.mjs:68` | `assert.equal(second.created, true, …)`，L69–72 核任务与文件数、新版字节。 |
| 19 | `D:/tmp/b06-m1/probes/q3-2-726-gm207-version-obligations.test.mjs:63` | `assert.notEqual(card.downloadState, 'downloaded', …)`，L102–105 核前段共享。 |
| 20 | `D:/tmp/b06-m1/probes/q3-3-728-inflight-keyless.test.mjs:62` | `assert.equal(second.created, true, …)`，L85–87 核两文件与两版字节。 |
| 21 | `D:/tmp/b06-m1/probes/q3-4-735-local-complete-counts.test.mjs:75` | `assert.equal(second.created, true, …)`，L58 核准入，L76–77 核两项计数。 |
| 22 | `D:/tmp/b06-m1/probes/q3-5-736-read-end-bytes.test.mjs:92` | `assert.notEqual(card.downloadState, 'downloaded', …)`，L93–94 核预览／定位空路径。 |
| 23 | `D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs:70` | L70–74 为 `assert.equal(row.present, false, …)`，确如整改报告 L32 所述。它与清单的偏差见 §3。 |

## 7. 五项最高要求

**FAIL** · 功能完整、公开面和修改空间有阻断，五项无法同时成立。

| 最高要求 | 判定及证据 |
|---|---|
| 1 · 功能完整 | **FAIL** · 六格命中 r9，Q3-6 两组受控复跑仍显示假红和错误的对象归属。另有实际派发阻断：`dispatch-body.template.md:27` 要求两席互比归并，一审单 L63 禁止给一审历史报告，而本轮二审在一审 PASS 后才产生。`PLAYBOOK.md:221–222` 将对照责任交给二审。 |
| 2 · 模块化 | **PASS** · 渲染器从头／模板单向生成两单。探针经 `_probe-lib.mjs:10` 加载候选的工厂与夹具导出签名，六个文件各服务对应判格，共用夹具的装配、P 场景播种及断言辅助均有实际调用。渲染与验证输出共同服务派生单生成，探针各自可直接脱离 UI 跑。未见 `extends` 或跨次运行可变状态，临时状态在各用例内，代码体积复算 `CODE_COUNT=0`，被审 `.mjs` 最大 4,588 B。公开面与规则冲突分别归本表第 4、5 项。 |
| 3 · 禁止补丁套补丁 | **PASS** · 复算产品清单确认无本轮代码覆写，临时探针直接对候选入口取证。红绿两侧用同一组文件和断言，变的是同一 `ROOT` 的候选路径。 |
| 4 · 禁止给不存在的东西加判定、校验 | **FAIL** · `_probe-lib.mjs:8` 导出 `REPO`，在被审工具与六个探针中只有定义命中，绿侧工作树取自 `B06_PROBE_ROOT`。Q3-6 的无条件断言另对确有生产读者的键施加了清单未规定的删除要求，见 §3。 |
| 5 · 必须留下良好的修改空间 | **FAIL** · Q3-6 的逐键报告字段和排除口径在清单 L77 与模板 L25 双写，判红逻辑又在清单 L76 和探针 L69–74 出现两套实际口径。派单白名单按节豁免造成的额外差异见 §4。 |

末行按 §1–§7 七个必审项计数。

B06_M1_WORKFLOW_SECOND_R1: PASS 4 / FAIL 3
