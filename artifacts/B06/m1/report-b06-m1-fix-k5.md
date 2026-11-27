# B06 M1 整改 r4-K5 报告（根因 R2：模块级可变状态无 `@state-holder` 登记）

## 1 方向判定
- 缺陷（一审 r10 §2.6 第 4 子条）：两处模块级 `Vue.observable` 持有者无代码内登记——
  `src/web/waterfall/preview-model.js:16`（`state.angles`，写 :26/:34、读 :19）、
  `src/web/waterfall/tag-cn.js:8`（`state.map`，写 :21、读 :11）。快照 `stateHolders` 只有 2 条，对不上。
- 结论 A（保留状态，补代码内登记＋机检）：状态本身有存在理由，删不掉——
  ① `state.angles` 是 REQ-D019-1 的**唯一角度事实**，跨组件共享（`CardActions.vue:71` 写、
  `WaterfallMasonry.vue:127`/`PreviewDialog.vue:78` 读）；改成「谁持有就谁传」需要把角度提升到
  `store.js` 或层层 prop 下传，等于给已 PASS 的 B05 结构加第二处表示，违反第 3/5 条。
  ② `state.map` 是标签词典的会话内缓存（`ensureTags` 启动预热一次、`translate` 纯查表），
  改纯函数就要每次调用都传表，`PreviewToolbar.vue:95` 每行渲染都得多一个参数来源。
  故按判据原文「若保留，登记行与快照必须能对上，且读写方清单完整」执行。
- 结论 B（登记格式可机检）：登记行写成 `// @state-holder <字段> write=a,b read=c,d`，
  用例由代码反推触碰点与之比对——避免「登记是散文、代码改了登记不改」的再次漂移。

## 2 交付项
| # | 结论 | 证据 | 说明 |
|---|---|---|---|
| 1 | DONE | `src/web/waterfall/preview-model.js:15` | `// @state-holder state.angles write=rotate90,resetAngle read=rotate90,resetAngle,rotationOf` |
| 2 | DONE | `src/web/waterfall/tag-cn.js:8` | `// @state-holder state.map write=ensureTags read=translate` |
| 3 | DONE | `src/web/waterfall/preview-model.js:4` | 删去「§2 登记的唯一持有者」散文自述（登记已落代码内，不留第二处表述） |
| 4 | DONE | `tests/unit/waterfall/state-holder-registry.test.js:73` | 用例①：本目录每个 `Vue.observable` 声明上方 ≤3 行内须有可解析的登记行 |
| 5 | DONE | 同文件 `:84` | 用例②：登记自报 write=/read= 与代码实际触碰点完全相等；且无未登记模块级 `let/var` |
| 6 | DONE | 同文件 `:100` | 用例③：`export-contract` 快照 `stateHolders` 行号＝代码登记行（跑真工具，非手写期望） |
| 7 | DONE（红·无登记） | `D:/tmp/b06-fix-k5/k5-red-marker.txt`：`ℹ tests 3 / pass 0 / fail 3`（`tag-cn.js:8 无 @state-holder 登记行`、`tag-cn.js 登记行不可解析`、`src/web/waterfall/tag-cn.js 快照行号须等于代码内登记行`） | 摘掉 tag-cn 登记行即红 |
| 8 | DONE（红·漏写方） | `k5-red-writer.txt`：`ℹ tests 3 / pass 2 / fail 1`，`AssertionError: tag-cn.js 写方不一致` | 加第二个 `state.map =` 写入函数即红 |
| 9 | DONE（绿） | `k5-green1.txt`：`ℹ tests 3 / pass 3 / fail 0` | 恢复登记后全绿 |
| 10 | DONE | `k5-targeted-final2.txt`：`node --test "tests/unit/waterfall/**/*.test.js"` → `tests 127 / pass 127 / fail 0` | 定向全绿（原 124 ＋ 本单 3） |
| 11 | DONE | `k5-family2.txt`：preview-model／tag-cn／726-display-row-single-point／726-badge-source-split／state-holder-registry 五族 → `tests 22 / pass 22 / fail 0` | 单 §1 指定不得回退的四族 |
| 12 | DONE | `k5-contract-holders.txt`：`state=4`，含 `src/web/waterfall/preview-model.js:15`、`src/web/waterfall/tag-cn.js:8`；`seqMissing []` | 快照与代码一致；原两条（`server/main.js:52`、`misc-search/artist-focus.js:4`）未受影响 |
| 13 | DONE | `CODE_COUNT=0`（`Get-ChildItem src,tests -Include *.js,*.mjs,*.cjs,*.jsx,*.ts,*.tsx,*.vue,*.css,*.scss,*.sass,*.less,*.html -Recurse \| ? Length -gt 20000`） | 本单三文件 5073／1035／6350 B，均 ≤20000 |

## 3 共灭证据（移走该问题，哪些输出一起失效）
- 移走「角度状态登记」：`preview-model.js` 的 `state.angles` 三函数读写面失去唯一权威来源说明，
  用例②对该文件的读/写方比对同时失效（`k5-red-marker.txt` 第 1、3 条）。
- 移走「词典状态登记」：`translate` 的查表来源与 `ensureTags` 的换表点不再可核，
  快照 `stateHolders` 少一条（`k5-contract-holders.txt` 现为 4 条，缺登记时 `state=2`）。
- 反证：`preview-model.js` 的 `resetAngle` 与 `rotate90` 是两个写点、`rotationOf` 只读，
  三者不同灭——用例②按「写/读」分开比对，正说明它们是同一问题的三种角色而非三个问题。

## 4 未触及 / 观察
- 未改账目、既有审核报告、`src/server/**`；未跑 e2e／Playwright／`npm test`；无 git 写操作。
- 观察（非本单引入，交二审／存量账）：`src/web/shell/exit-flow.js:7` 同类模块级 `Vue.observable`
  只在 `ledger/legacy-audit.md:132` 登记、无代码内 `@state-holder`（一审 r10 O-11）。
  该文件不在本单写面（`src/web/shell/**`），本单扫描面按边界只取 `src/web/waterfall`。
- 观察：`src/web/shell/store.js`、`panel-stream.js` 属豁免名单，未在本单扫描面内。

## 5 五项自证
- **功能完整**：两处持有者均有代码内登记（#1/#2）＋三条可运行用例（#4—#6）＋红绿各一（#7—#9），
  seq 面 `726/736/1066` 快照 `seqMissing=[]`（#12）。
- **模块化**：登记只加注释行，导出面与 import 图零变化（快照 `modules=296` 与改前同）；
  无新增 `extends`；状态仍只有这两个持有者，读写方清单由代码反推并与登记相等（#5）。
- **禁止补丁套补丁**：未新增兼容层或第二份状态；删掉 `preview-model.js:4` 的散文自述（#3），
  使「谁是持有者」只有代码内一处权威表示。
- **禁止给不存在的东西加判定**：用例只校验**已存在**的登记行与**已存在**的触碰点，
  不为「将来可能新增的持有者」写回退；扫描面固定在真实存在的目录，无不可达分支。
- **修改空间**：以后新增持有者只需在该文件加一行同格式登记，用例自动纳入（`holdersOf` 目录扫描）；
  改读写方只需改登记行，不必改用例——同一事实只在一处表示。

B06_M1_FIX_K5: DONE 13 / PARTIAL 0
