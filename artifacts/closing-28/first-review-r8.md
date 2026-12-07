# CLOSING-28 独立一审 r8

B02 · seq 1098。基线为 `artifacts/closing-28/review-r5.md` 的 R5-01，整改依据为
`artifacts/closing-28/rem-r7.md`。本轮复核 R5-01、本轮 Diff（`startup-discovery.js`
的证据提级/合并与新增回归用例）及直接消费方，并按派单跑定向、全量、体积、四支
校验器、需求包核查与最高要求五项。运行环境 Node `v24.21.0`。

## 一、候选与差异范围

候选为 `HEAD=92214ece13802eb25fad7ebfe6f5383300ab1670` 加当前工作树。`src/`、`tests/`
相对 HEAD 共 19 个改动或新增文件（12 个 M、7 个 ??），按路径排序、以 LF 拼接
「文件 SHA-256 空格 路径」所得 SHA-256 为
`9d926215a1b2bf16a806221bf4e58633183d36ae139d4932707d7fa9e6f442ce`，审核前后逐字节一致。

相对 r7 候选（`9124b0fc…`）只有两个文件更新，mtime 均为 13:02，其余 17 件不晚于
10:27：

| 文件 | r7 → r8 | 本轮内容 |
| --- | --- | --- |
| `src/server/identity/startup-discovery.js` | 16,323 → 16,954 B | `:24–34` 新增私有 `promoteEvidence`，`:103` 调用 |
| `tests/integration/identity/1098-c28-local-work-promotion.test.mjs` | 3,190 → 5,620 B | `:74–136` 新增 R5-01 用例；`:9–72` C28-10 未改 |

`tools/export-contract.mjs --seqs 1098` 快照与 `rem-r6-contract-snapshot.json` 逐项比对：
`modules` 486、`seq=274/1`、`missing=0`、`state=28`、`seqTests["1098"]=29` 均相同；
全部模块条目中只有 `startup-discovery.js` 变化，`exports`（`discoverPendingIdentities`）、
`imports`（4 条）、`stateHolders`（空）逐项一致，`bytes` 16,323 → 16,954。即本轮只改
该模块的私有实现与用例，未动导出面、依赖边或状态持有者。

## 二、R5-01 · 同一已核实作品回链不再以两个等级写入

**实现。** `startup-discovery.js:26–34` 的 `promoteEvidence(current, historical)`：

1. 只把本轮 `current` 中的 `local_work_candidate` 转成 `local_work_author`；
2. 以 `source + workId + url` 收集本轮已提升的作品回链；
3. 合并旧 `pending` 证据时，跳过与已提升回链同一标识的旧 `local_work_candidate`；
4. 其余旧证据（本轮未再核实的候选、`catalog_tag`、`homepage_link` 等）仍经既有
   `mergeEvidence`（`binding.js:179–187`）原样合入。

调用点只有 `:103` 一处，绑定仍经 `autoAssociate → writeBinding` 唯一写入路径；
`binding.js:105` 的 `verifiedLocalWork` 与 `:162` 的 `addAccount` 证据数组都直接消费
该合并结果。`rg -n "local_work_candidate|local_work_author|LOCAL_WORK_EVIDENCE" src`
显示 `candidate → verified` 的转换点仍只有 `startup-discovery.js:27–28` 一处。

**独立复现（review-r5 原脚本，标准输入运行）。** 当前候选退出 0，实际输出：

```text
{"prior":[["local_work_candidate","Y","71"]],
 "after":[["local_work_author","Y","71","/artworks/61"],
          ["local_work_author","Y","72","/artworks/62"]],
 "state":"confirmed","inFetchScope":true,"fetched":[],
 "tasks":[["full_history","queued"]],
 "pixivWorkReads":["/ajax/illust/61","/ajax/illust/62"]}
```

Y/71 只有一条 `local_work_author`，旧 `local_work_candidate` 不再写入
`account.binding_evidence`；两条本轮核实回链、画师确认、入抓取集合与单条
`full_history` 任务均保持。review-r5 中同一脚本原为 1 fail，本轮转绿。

**红态敏感性（独立）。** 用 `node:module` 的 `registerHooks` 仅在进程内把
`promoteEvidence` 还原为 r6 的「提级本轮、合并旧证据但不过滤」行为，同一用例实得：

```text
expected: [ 'local_work_author', '/artworks/61' ]
actual:   [ 'local_work_author', '/artworks/61' ],
          [ 'local_work_candidate', '/artworks/61' ]
# tests 2 / pass 1 / fail 1，退出 1（失败点 :121）
```

新增用例确能捕获 R5-01 的重复写入。

## 三、R4-01 与直接消费方

- **R4-01 未回退。** `review-r4.md` 的原复现脚本在当前候选退出 0：
  `after=[["homepage_link",null,null],["local_work_candidate","Y","71"]]`、
  `state=pending_identity`、`inFetchScope=false`、`fetched=[]`、`tasks=[]`；第二轮无
  `/ajax/illust/` 请求。本轮未再核实的旧候选保持原等级，未被提级过滤误删。
- **C28-10 用例**（`:9–72`）在定向集内通过；C28-07／08／09 的既有仲裁用例同集通过。
- **消费方。** `binding.js:105` 只读 `kind` 判强证据；`:162` 将合并后的证据写入账号行；
  `repository.js:173–197` 编解码并在 `listAccounts*` 返回完整数组；`conflicts.js:13–19`
  只把该数组作为展示用归属证据。去重后消费方收到单条 `local_work_author`，无行为回退。

## 四、最高要求五项

1. **功能完整（本轮范围通过）。** R5-01 有 `文件:行`（`startup-discovery.js:26–34,103`）、
   用例名（`1098 R5-01 a rechecked local work keeps one verified backlink instead of a
   duplicate candidate`）与独立红绿输出三样证据；seq 1098 归属与 29 件用例未变。
   R4-01 与 C28-07/08/09 由独立复现及定向集复核。
2. **模块化通过。** 改动是 `src/server/identity` 领域层内的私有纯函数（证据数组 →
   合并数组，不读写外部）；无新导出、无新 import 边、无 `extends`、无模块级可变状态；
   领域用例不触 UI；文件 16,954 B < 20,000 B。单一职责：该函数只回答「本轮已核实回链
   如何与旧证据合并」，移走 R5-01 问题则整段输出一起失效。
3. **禁止补丁套补丁通过。** 没有旁路、覆写或兼容层；「候选何时算已核实」仍只有
   `startup-discovery.js` 这一处权威实现，合并仍复用 `binding.js` 的 `mergeEvidence`，
   绑定写入仍只有 `autoAssociate → writeBinding` 一条路径。
4. **禁止给不存在的东西加判定通过。** 过滤只作用于旧 `pending` 证据中的
   `local_work_candidate`，且只在同一 `source/workId/url` 已在本轮提升时生效；C28-10
   证明未再核实的候选不被过滤，分支真实可区分。无新公开面、无不可达分支、无回退。
5. **修改空间通过（附观察）。** 回链标识只在 `promoteEvidence` 内使用，调用点一行；
   不引入新字段或第二处持久事实。后续证据语义调整集中在该函数。

## 五、独立门禁

| 门禁 | 实际输出 |
| --- | --- |
| 定向命令（见下） | `tests=339 pass=339 fail=0 cancelled=0 skipped=0 duration_ms=141979.2276`，退出 0 |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests=2808 pass=2807 fail=0 cancelled=0 skipped=1 duration_ms=863727.8818`，退出 0。跳过项为 `r5 B1 监听不过` 环境用例（全部候选口被占用时不可构造） |
| `src/`、`tests/` 按 pre-commit 代码后缀检查 `Length -gt 20000` | `CODE_TOTAL=1441`、`CODE_COUNT=0`，最大 `tests/integration/waterfall/view.test.js`（19,926 B） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4），退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true`，退出 0 |
| `git diff --check -- src tests` | 无输出，退出 0 |
| `node tools/check-dispatch.mjs artifacts/closing-28/dispatch-first-review-r8.md` | `OK`（11 行），退出 0 |
| `node tools/export-contract.mjs --seqs 1098` | `modules=486 seq=274/1 missing=0 state=28`，退出 0；仅 `startup-discovery.js` 条目 `bytes` 变化 |

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' 'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs 'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' 'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*' 'tests/unit/b12/946-*.test.mjs' 'tests/unit/b12/832-*.test.mjs'
```

## 六、观察（非阻断）

- **W-01 · 回链标识表达式在 `promoteEvidence` 内出现两次**（`:31` 与 `:33` 的
  `source + workId + url` 模板串）。语义仍只在该函数内，改动面很小；若日后调整标识
  字段需同改两行，可提为函数内局部键函数。`rem-r7.md` 所述「只定义一次」按字面不成立，
  但不影响行为或本轮五项判定。
- **W-02 · 事实更正。** r7 报告写「1098 对应 28 个测试文件」，本轮快照与
  `rem-r6-contract-snapshot.json` 均为 29 件。属前轮报告计数笔误，代码与归属未变。

## 结论

R5-01 已按 `review-r5.md` 关闭：同一已重新核实的作品回链只保留提升后的
`local_work_author` 一条，旧 `local_work_candidate` 不再重复写入；未再核实的旧候选
等级不变。独立复现由失败转通过，新增用例在还原 r6 行为时可复现变红。R4-01 与
C28-07/08/09 未见回退。定向 339/339、全量 2807 pass／0 fail、体积 `CODE_COUNT=0`、
四支校验器、需求包核查与派单校验均通过，候选指纹在审核前后一致。最高要求五项在本轮
范围内成立；W-01、W-02 为非阻断观察。

CLOSING28_FIRST_R8: PASS
