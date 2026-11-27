# B06 M1 工作流整改 R 报告（按工作流二审 r1 的 FAIL 逐条处置）

- 唯一依据：`artifacts/B06/review/B06-m1-workflow-second-r1.md`（`SECOND_REVIEW_FULL: FAIL/3`，§3／§4／§7 三项 FAIL，逐项含实测 `文件:行`）。
- 范围：只改工作流交付物——`D:/tmp/b06-m1/**`（共用清单、模板、渲染器、探针）与本报告。`src/**`、`tests/**` 只读，未写一个字节（§5 有 mtime 取证）。
- 结论：**DONE 5 / PARTIAL 0**。五项处置均按「先跑红、再改、再跑绿」执行，原始输出在 `D:/tmp/b06-m1/evidence-r/`。

## §0 口径与取证位置

- 红侧根＝`D:/tmp/b06-second-r9/isolated`（六条缺口取证时点的未修候选）；绿侧根＝当前工作树（`B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"`）。
- 本轮证据目录 `D:/tmp/b06-m1/evidence-r/`：`red-all.tap.txt`、`green-all.tap.txt`、`red-<探针>.tap.txt`、`green-<探针>.tap.txt`、`control-prod-reader.tap.txt`、`control-wrong-owner.tap.txt`、`render-check-red.txt`、`render-check-green.txt`。
- `D:/tmp/b06-m1/probes/out-r9-*.tap.txt`、`out-green-*.tap.txt` 是 Q 轮（旧 Q3-6 口径）的取证留存，不是当前口径；当前口径只认 `evidence-r/`，清单 §4 的指针已同步改为本报告与 `evidence-r/`。
- Q 轮报告 `report-b06-m1-fix-q.md` 的 §4（两单差异范围）与 §1 的 Q3-6 行已被本报告 R-02／R-05／R-01 取代；按「证据只增不改」不重写 Q 报告，冲突时以本报告与实物为准。

## §1 逐条处置（报告项号 → 改动位置 → 复现命令 → 改前/改后）

### R-01 · 报告 §3 清单可判性（Q3-6 文字判据与探针口径冲突、对象归属不可辨）

- **改动位置**
  - `D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs:11-13`：每个表面各自的接收者名（`waterfallDomain|waterfall|domain` / `downloadDomain|download|domain`）。
  - `D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs:23-28`：读者匹配按「表面 + 接收者 + 键」三元组，不再按键名汇总。
  - `D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs:92-96`：断言改为「键在且该对象生产读者为 0 才红」（`!row.present || row.prodReaders > 0`），与清单口径一致。
  - `D:/tmp/b06-m1-checklist.md:76`：反例造法与读者归属写成按表面分别取接收者，明写 `download.recovery`／`waterfallDomain.stop` 不计入本键。
- **复现命令**

```text
$env:B06_PROBE_ROOT='D:/tmp/b06-m1/controls/prod-reader'; node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs
$env:B06_PROBE_ROOT='D:/tmp/b06-m1/controls/wrong-owner'; node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs
node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs   # 红：r9 根
```

- **改前**（二审受控复跑，`q3-6-prod-reader-control.tap.txt`／`q3-6-wrong-owner-control.tap.txt`）：两个对象都带真实生产读者，旧探针仍判 `exit 1`；对象对调后仍打印 `PRODUCTION_READER`，无法区分归属。

```text
# Q3_6 {"verdict":[{"object":"waterfallDomain","key":"recovery","present":true,"prodReaders":1,...,"verdict":"PRODUCTION_READER"},{"object":"downloadDomain","key":"stop","present":true,"prodReaders":1,...,"verdict":"PRODUCTION_READER"}],...,"prodHits":[{"key":"recovery","line":"download.recovery?.recoveryOf(1);"},{"key":"stop","line":"waterfallDomain.stop?.();"}]}
not ok 1 - Q3-6 / 公开面 / recovery 与 stop 不得只由测试消费
  error: 'waterfallDomain.recovery 仍在生产返回面（PRODUCTION_READER）...' / true !== false
# pass 0 / # fail 1
```

- **改后**（`evidence-r/control-*.tap.txt`）：
  - 真实生产读者（`download.stop();`、`waterfallDomain.recovery.recoveryOf(1);`）：`exit 0`，`prodReaders:1`，两键 `PRODUCTION_READER` → `# pass 1 / # fail 0`。旧口径下的假红消除。
  - 对象对调（`download.recovery`／`waterfallDomain.stop`）：`exit 1`，两键 `prodReaders:0`、`TEST_ONLY/ZERO_READER`（`prodHits:[]`）→ `# pass 0 / # fail 1`。归属正确，不再互相顶替。
  - r9 未修候选仍红：两键 `present:true, prodReaders:0, TEST_ONLY/ZERO_READER`（`evidence-r/red-q3-6-*.tap.txt`）。
  - 当前工作树仍绿：两键 `present:false, verdict:ABSENT`（`evidence-r/green-q3-6-*.tap.txt`）。

### R-02 · 报告 §4 派生单单一表示（`§2 核法` 复述 Q3-6；4 处额外差异；渲染器整节豁免）

- **改动位置**
  - `D:/tmp/b06-m1/dispatch-body.template.md:4`：轮次、唯一交付物路径、首行、末行并入一行，四值全部由渲染器派生。
  - `D:/tmp/b06-m1/dispatch-body.template.md:18-22`：删除 `Q3-6`、`R14-7`、`R14-8` 三条复述，§2 只留通行核法；判据正文只在清单。
  - `D:/tmp/b06-m1/dispatch-body.template.md:37`：免验句改为两席同文（不再是每席一份）。
  - `D:/tmp/b06-m1/render-dispatch.mjs:11-24`：每席只填「席位、轮次」两个事实，路径/首行/末行由 `reportOf`／`valuesOf` 派生。
  - `D:/tmp/b06-m1/render-dispatch.mjs:53-90`：自检由「整节白名单」改为逐行比对——把两侧声明字段的取值回填成 `{{KEY}}` 后正文必须全等，任何一行还原后仍不同即 FAIL。
  - `D:/tmp/b06-m1/render-dispatch.mjs:50-51,96-99`：新增 `--check`（只比对不写盘）并输出差异行及其字段。
- **复现命令**

```text
node D:/tmp/b06-m1/render-dispatch.mjs
node D:/tmp/b06-m1/render-dispatch.mjs --check
git --no-pager diff --no-index --no-ext-diff --no-textconv --unified=1 -- D:/tmp/b06-m1/dispatch-first.md D:/tmp/b06-m1/dispatch-second.md
node tools/check-dispatch.mjs --strict D:/tmp/b06-m1/dispatch-first.md D:/tmp/b06-m1/dispatch-second.md
```

- **改前**（二审 §4）：§0 席位内 5 行不同（席别＋轮次＋路径＋首行＋末行），另加 §4.1 与 §5；渲染器 `render-dispatch.mjs:69-76` 豁免整个「席位」节，仍输出 `PASS PAIR`。`§2 核法` L41 另复述 Q3-6 的逐键字段与排除口径。
- **改后**（`evidence-r/render-check-green.txt`，`git diff` 全文见 §2）：

```text
PASS PAIR first=D:/tmp/b06-m1/dispatch-first.md second=D:/tmp/b06-m1/dispatch-second.md
diff-lines=3 :: 19(SEAT_MODEL), 20(ROUND+REPORT_PATH+FIRST_LINE+LAST_LINE), 57(PREV_FAIL)
declared-fields=SEAT_MODEL,ROUND,REPORT_PATH,FIRST_LINE,LAST_LINE,PREV_FAIL
normalized-identical=true
```

  三类差异＝席别与模型（L19）／轮次与交付物（L20，含路径与首末行，全部派生）／上轮 FAIL 清单（L57）。原先的 5 行降为 2 行，且 4 个值由同一 `{side, round}` 单点派生，不再能各自漂移。
- **自检不是空跑**（红）：把第二单 `§2` 的一句改一个字后跑 `--check`，`exit 1`，指名 `line 36 差异不在声明字段内`；重新渲染后 `--check` 回 `exit 0`。改前/改后各自输出在 `render-check-red.txt`／`render-check-green.txt`。

### R-03 · 报告 §7.1 功能完整的派发阻断（两席互比归并 vs 一审无历史报告）

- **改动位置**
  - `D:/tmp/b06-m1/dispatch-body.template.md:18-22`：删除「与另一级对照」的共席要求（原 `:27`），两单不再给一审下这条义务。
  - `D:/tmp/b06-m1-checklist.md:12`：两级分工只写在清单（二审对照一审并出 `ROOTCAUSE_ALIGN`；一审只写本级归因）。
  - `D:/tmp/b06-m1/render-dispatch.mjs:26-35`：§5 只承载每席的输入事实——一审「无历史报告」，二审只给一审报告路径（路径由 `reportOf` 派生，无手写轮次）。
- **复现命令**

```text
node D:/tmp/b06-m1/render-dispatch.mjs
rg -n "ROOTCAUSE_ALIGN" D:/tmp/b06-m1 D:/tmp/b06-m1-checklist.md
```

- **改前**：`dispatch-body.template.md:27` 要求「与另一级（一审对二审／二审对一审）的归并结论对照」，而一审单 `:63` 写「一审输入不含任何历史报告」；本轮二审在一审 PASS 后才产生。两条在同一派单内不可同时成立。
- **改后**：`ROOTCAUSE_ALIGN` 只剩清单 `:12` 一处（`rg` 输出 1 行）；两单 §5 分别为「无（首轮全量）。一审输入不含任何历史报告……」与「见 `artifacts/B06/review/B06-m1-build-first-r15.md`（被审对象，不是新判据）。」，无互斥要求。

### R-04 · 报告 §7.4 无调用公开面（`_probe-lib.mjs:8` 的 `REPO`）

- **改动位置**：`D:/tmp/b06-m1/probes/_probe-lib.mjs`（删除 `export const REPO`；现 `:7` 为 `ROOT`，`:9` 为 `load`）。
- **复现命令**

```text
rg -n "export const REPO" D:/tmp/b06-m1
rg -n "md5|until\(|seedPWork|ROOT|\bload\(" D:/tmp/b06-m1/probes -g "*.mjs"
```

- **改前**：`_probe-lib.mjs:8:export const REPO = 'D:/program files/tools/codeg-YDP';`，被审工具与六个探针中只有定义命中；绿侧根实际取自 `B06_PROBE_ROOT`。
- **改后**：`rg -n "export const REPO"` → `exit 1`（0 命中）。其余导出全部有调用方：`ROOT`→q3-6，`load`→六条，`md5`→q3-2，`until`→q3-1/3/4/5，`seedPWork`→q3-1/3。

### R-05 · 报告 §7.5 同一事实双写（Q3-6 字段/口径两处、白名单豁免）

- **改动位置**
  - `D:/tmp/b06-m1/dispatch-body.template.md:18-22`：删掉模板中的 Q3-6 字段与排除口径，只留「唯一判据载体」。
  - `D:/tmp/b06-m1-checklist.md:76`：字段清单与排除口径的唯一正文；`:78` 改为「必须逐键转录上栏所列字段」，不再重复字段名与排除口径。
  - `D:/tmp/b06-m1/render-dispatch.mjs:53-90`：白名单只保留「声明字段取值」，取消按节豁免。
  - `D:/tmp/b06-m1/probes/q3-6-public-surface-recovery-stop.test.mjs:1-4`：探针头只声明判据来源与对象级归属，不再复述红/绿规则。
- **复现命令**

```text
rg -n "present／prodReaders／testReaders／verdict" D:/tmp/b06-m1 D:/tmp/b06-m1-checklist.md
rg -n -F "waterfallDomain|downloadDomain|download|domain" D:/tmp/b06-m1 D:/tmp/b06-m1-checklist.md
```

- **改前**：字段与排除口径在清单 L77 与模板 L25 双写；判红规则在清单 L76 与探针 L69–74 是两套（`present===false` vs `present && prodReaders===0`）；渲染器按节豁免放过 §0 内 4 处差异。
- **改后**：`present／prodReaders／testReaders／verdict` 全仓只剩清单 `:76` 一处；旧的「四 handle 并搜」字符串 0 命中；模板无 Q3-6 正文；探针断言行与清单同口径（R-01 已实跑证明）。

## §2 两单 diff 实跑

命令与退出码（`git --no-index` 有差异时 `exit 1`，属预期）：

```text
git --no-pager diff --no-index --no-ext-diff --no-textconv --unified=1 -- D:/tmp/b06-m1/dispatch-first.md D:/tmp/b06-m1/dispatch-second.md
```

完整差异（只 3 行，全部落在声明类）：

```diff
diff --git a/D:/tmp/b06-m1/dispatch-first.md b/D:/tmp/b06-m1/dispatch-second.md
index 9c9f99e..f300f26 100644
--- a/D:/tmp/b06-m1/dispatch-first.md
+++ b/D:/tmp/b06-m1/dispatch-second.md
@@ -18,4 +18,4 @@

-- 席别与模型：一审（独立会话，Codeg 助手列表顺序席）
-- 轮次：r15；允许写唯一交付物：`artifacts/B06/review/B06-m1-build-first-r15.md`；报告首行 `FIRST_REVIEW_FULL: PASS/<n>`；报告末行 `B06_M1_BUILD_REVIEW_FIRST_R15: PASS <n> / FAIL <n>`
+- 席别与模型：二审（独立会话，gpt-6.1-sol / ultra）
+- 轮次：r10；允许写唯一交付物：`artifacts/B06/review/B06-m1-build-second-r10.md`；报告首行 `SECOND_REVIEW_FULL: PASS/<n>`；报告末行 `B06_M1_BUILD_REVIEW_SECOND_R10: PASS <n> / FAIL <n>`
 - 其余目录（`artifacts/`、`src/`、`tests/`、`ledger/`、`_intake/`、`sources/`）只读，不跑构建/测试/提交、不做 git 写操作。
@@ -56,3 +56,3 @@

-无（首轮全量）。一审输入不含任何历史报告；上轮阻断清单属二审对象，不进一审输入。
+见 `artifacts/B06/review/B06-m1-build-first-r15.md`（被审对象，不是新判据）。

```

五项原文机检两单均通过：

```text
PASS D:/tmp/b06-m1/dispatch-first.md five-lines=11
PASS D:/tmp/b06-m1/dispatch-first.md scope BATCH=B06 SEQ=708-739,1030,1031,1066,1070 MUTATE=1 条
PASS D:/tmp/b06-m1/dispatch-first.md method-words=0
PASS D:/tmp/b06-m1/dispatch-second.md five-lines=11
PASS D:/tmp/b06-m1/dispatch-second.md scope BATCH=B06 SEQ=708-739,1030,1031,1066,1070 MUTATE=1 条
PASS D:/tmp/b06-m1/dispatch-second.md method-words=0
```

## §3 六条探针实跑

每文件各跑一次（`node --test --test-reporter=tap <探针>`），红＝默认 r9 根，绿＝`B06_PROBE_ROOT` 指向工作树。原始输出 `evidence-r/{red,green}-*.tap.txt`。

| 探针 | 红（r9 根） | 绿（工作树） |
|---|---|---|
| `q3-1-721-same-path-keyless` | `exit 1` · `# pass 0 / # fail 1` | `exit 0` · `# pass 1 / # fail 0` |
| `q3-2-726-gm207-version-obligations` | `exit 1` · `# pass 1 / # fail 1` | `exit 0` · `# pass 2 / # fail 0` |
| `q3-3-728-inflight-keyless` | `exit 1` · `# pass 0 / # fail 1` | `exit 0` · `# pass 1 / # fail 0` |
| `q3-4-735-local-complete-counts` | `exit 1` · `# pass 0 / # fail 1` | `exit 0` · `# pass 1 / # fail 0` |
| `q3-5-736-read-end-bytes` | `exit 1` · `# pass 0 / # fail 1` | `exit 0` · `# pass 1 / # fail 0` |
| `q3-6-public-surface-recovery-stop` | `exit 1` · `# pass 0 / # fail 1` | `exit 0` · `# pass 1 / # fail 0` |

聚合一次跑（同一组文件、两个根）：

```text
RED   EXIT=1  # tests 7 / # pass 1 / # fail 6   (evidence-r/red-all.tap.txt)
GREEN EXIT=0  # tests 7 / # pass 7 / # fail 0   (evidence-r/green-all.tap.txt)
```

两个归属控制（只换 `src/server/main.js` 的两行读者，其余字节相同，`D:/tmp/b06-m1/controls/`）：

```text
prod-reader   EXIT=0  recovery/stop 均 present:true, prodReaders:1, PRODUCTION_READER
wrong-owner   EXIT=1  recovery/stop 均 present:true, prodReaders:0, TEST_ONLY/ZERO_READER
```

## §4 五项最高要求逐条表态

| 项 | 表态与证据 |
|---|---|
| 1 · 功能完整 | **成立**。二审 3 项 FAIL 的 5 个具体缺陷各有红→绿实跑：Q3-6 口径与归属四组（r9 红／工作树绿／真实读者控制绿／错归属控制红）、两单差异 3 行（`render-check-*`）、派发互斥消除（`rg ROOTCAUSE_ALIGN` 1 处）、`REPO` 0 命中、字段单写（`rg` 1 处）。 |
| 2 · 模块化 | **成立**。清单只承载判据、模板只承载版式、渲染器只做派生与差异核验、探针只做断言，依赖单向（探针→候选、渲染器→模板）。未新增 `extends`；`--check` 是同一函数的只读模式，不是兼容分支。本轮改动文件最大 4 214 B（`render-dispatch.mjs`），被审 `.mjs` 最大 4 588 B（q3-2），`src/tests` 超 20 KB count=0。 |
| 3 · 禁止补丁套补丁 | **成立**。没有保留旧口径再叠新分支：旧的「四 handle 并搜」「整节白名单」「共席对照」是删除，不是并存；探针仅在原文件内改判据，未新建第二份探针或第二份清单。 |
| 4 · 禁止给不存在的东西加判定 | **成立**。`REPO` 零调用导出删除；探针不再对「有真实生产读者的键」施加清单未规定的删除要求；`present===false` 的无条件断言已改为清单口径；`_probe-lib.mjs` 其余导出全部有调用方（R-04 列举）。 |
| 5 · 必须留下良好的修改空间 | **成立**。同一事实只留一处：Q3-6 字段仅清单 `:76`；两级分工仅清单 `:12`；每席取值只从 `SEATS` 的 `{side, round}` 派生，改轮次只改一个字符，路径与首末行跟着走；两单差异可被 `--check` 逐行指认，不再靠整节豁免。 |

## §5 范围与未动项

- `src/**`、`tests/**` 零写入：`PRODUCT_LATEST=2026-11-24 23:52:58`（`src/server/download/service.js`），本轮开工晚于 `2026-11-25 01:00`。
- 未改产品逻辑、未改产品测试、未做 git 写操作、未新建第二份清单、未保留旧模板副本。
- 两个归属控制树只在 `D:/tmp/b06-m1/controls/` 内改 `src/server/main.js` 两行，用于证明探针归属可辨；不进入产品目录。

B06_M1_FIX_R: DONE 5 / PARTIAL 0
