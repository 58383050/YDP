# CLOSING-28 独立一审 r7

B02 · seq 1098。基线为 `artifacts/closing-28/review-r4.md` 的 R4-01，整改依据为
`artifacts/closing-28/rem-r6.md`。本轮复核 R4-01、本轮 Diff（`startup-discovery.js`
的提级顺序与新增回归用例）及直接消费方的联动回归，并按派单跑定向、全量、体积、
四支校验器与需求包核查。

候选为 `HEAD=92214ece13802eb25fad7ebfe6f5383300ab1670` 加当前工作树。`src/`、`tests/`
相对 HEAD 共 19 个改动或新增文件（12 个 M、7 个 ??），按路径排序后以 LF 拼接
「文件 SHA-256 空格 路径」，SHA-256 为
`9124b0fc40332895a8f1c7dcc15bb6d4b3fcc5932ff4898b9930f427c434084c`，审核前后逐字节一致。
运行环境 Node `v24.21.0`。

与 `rem-r6-contract-snapshot.json` 逐项比对：`startup-discovery.js` 的 `exports`、
`imports`、`stateHolders` 相同，`bytes` 16,323 → 16,323；`seqTests["1098"]` 相同；
`seqNeed`／`seqHave`／`seqMissing`／`stateHolders` 相同。即当前候选就是 rem-r6 的交付物，
此后没有源码变动。

## 一、R4-01 · 历史本地作品候选不再被提级

**实现。** `startup-discovery.js:87–95`：`pending` 只取本轮活跃且同 UID 的候选；先对
`only.evidence`（本轮 `reconcileSource` 仲裁输出）做一次
`local_work_candidate → local_work_author` 的 `map`，再用既有 `mergeEvidence`
（`binding.js:179–187`）合入 `pending.evidence`。旧证据原样保留，不参与转换。
`writeBinding` 的 `verifiedLocalWork`（`binding.js:105`）因此只反映本轮核实，
`afterBind`（`binding.js:41–46`）不会把历史待审作品当成已核实去确认身份或入抓取集合。

**用例。** `tests/integration/identity/1098-c28-local-work-promotion.test.mjs:9–72`
（`1098 C28-10 a historical local-work candidate is not promoted by a homepage-link binding`）：
第一轮只留下 P/610 `pending` ＋ `local_work_candidate`（`:40–45`）；第二轮仅凭旧 Y/710
记录的主页外链核验 P/610（无 `/ajax/illust/` 请求），断言绑定证据等级为
`homepage_link` ＋ `local_work_candidate`（`:56`），画师保持 `pending_identity`、
无抓取集合、无抓取任务（`:57–71`）。

**独立复现（review-r4 原脚本）。** 当前候选退出 0，实际输出：

```text
{"prior":[["local_work_candidate","Y","71"]],
 "after":[["homepage_link",null,null],["local_work_candidate","Y","71"]],
 "state":"pending_identity","inFetchScope":false,"fetched":[],"tasks":[],
 "secondRound":["/post.json?...","/artist.json?name=other_artist","/artist.json?name=y_alias",
   "/artist/show/710","/ajax/user/610?full=1","/artist.json?name=other_artist","/artist/show/799"]}
```

r4 时同一脚本退出 1，`after` 含 `local_work_author`、`state=confirmed`、
`inFetchScope=true`、`fetched=[["P","610"]]`、`tasks=[["full_history","done"]]`。
原阻断已关闭。

**红态敏感性（独立）。** 用 Node `registerHooks({ load })` 仅在内存把 `:91–95` 换回 r5 的
「先合并旧证据、再对合并结果统一提级」，同一用例实得：

```text
expected: ['homepage_link', 'local_work_candidate']
actual:   ['homepage_link', 'local_work_author']
# tests 1 / pass 0 / fail 1，退出 1
```

新用例确能捕获原缺陷，`rem-r6-red.log` 记录一致。

## 二、既有阻断与直接消费方

- R3-01／R3-02 未被本轮改动回退：`1098-c28-link-arbitration.test.mjs` 的 C28-07／08／09
  在定向集内全部通过；记录外链与作品回链仍共用 `reconcileSource` 一个仲裁点，
  绑定仍只经 `autoAssociate → writeBinding` 唯一写入路径。
- 转换点唯一：`rg -n "local_work_candidate|local_work_author|LOCAL_WORK_EVIDENCE" src tests`
  显示 `candidate → author` 只在 `startup-discovery.js:92–93`；`binding.js:105,108`
  只读 `kind` 决定确认与入队，不产生转换。
- 归属快照：`tools/export-contract.mjs --seqs 1098` →
  `modules=486 seq=274/1 missing=0 state=28`；`startup-discovery.js` 的
  `exports=["discoverPendingIdentities"]`、`stateHolders=[]`；1098 对应 28 个测试文件，
  含新增的 `1098-c28-local-work-promotion.test.mjs`。

## 三、最高要求五项

1. **功能完整（本轮范围通过）。** R4-01 有 `文件:行`、用例名、独立红绿输出三样证据；
   seq 1098 归属未变，本轮未新增欠账。R3-01／R3-02 的既有结果由定向集复核。
2. **模块化通过。** 改动留在 `src/server/identity` 领域层既有仲裁函数内：无新导出、
   无新 import 边（快照与 rem-r6 逐项一致）、无 `extends`、无模块级可变状态；
   领域行为由无 UI 的集成用例覆盖；文件 16,323 B < 20,000 B。
3. **禁止补丁套补丁通过。** 只调整既有表达式的执行顺序，没有新增旁路、并行实现或
   兼容层；「候选何时算已核实」仍只有这一处权威实现。
4. **禁止给不存在的东西加判定通过。** 转换只作用于本轮 `only.evidence`；旧证据只经
   既有 `mergeEvidence` 合并；无新增公开面、无新增校验分支、无不可达分支。
5. **修改空间通过。** 「本轮核实」与「历史待审」由两个数组的位置区分，未引入新标志位
   或新字段；后续调整证据语义只需改这一处转换。附 W-01 观察。

## 四、独立门禁

| 门禁 | 实际输出 |
| --- | --- |
| 定向命令（见下） | `tests=338 pass=338 fail=0 cancelled=0 skipped=0 duration_ms=132496.6445`，退出 0 |
| `node --test --test-concurrency=1 --test-reporter=tap`（洁净复跑） | `tests=2807 pass=2806 fail=0 cancelled=0 skipped=1 duration_ms=804660.1025`，退出 0。跳过项为 `r5 B1` 环境用例（全部候选口被占用时环境不可构造） |
| `src/`、`tests/` 按 pre-commit 代码后缀检查 `Length -gt 20000` | `FILES=1441 CODE_COUNT=0`，最大 `tests/integration/waterfall/view.test.js`（19,926 B） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4），退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true`，退出 0 |
| `git diff --check -- src tests` | 退出 0 |
| `node tools/check-dispatch.mjs artifacts/closing-28/dispatch-first-review-r7.md` | `OK`（11 行），退出 0 |
| `node tools/export-contract.mjs --seqs 1098` | `modules=486 seq=274/1 missing=0 state=28`，退出 0；模块条目与 rem-r6 快照逐项一致 |

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' 'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs 'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' 'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*' 'tests/unit/b12/946-*.test.mjs' 'tests/unit/b12/832-*.test.mjs'
```

## 五、观察（非阻断）

- **W-01 · 同一作品重新核实时会留下两条同 url 的等级记录。** 若某作品本轮重新核实，
  而旧 `pending` 候选恰好携带同一作品的 `local_work_candidate`，`mergeEvidence` 按
  `kind+url` 去重，会同时保留 `local_work_author` 与 `local_work_candidate`。实测夹具：
  P/610 绑定证据为
  `[["local_work_author",".../artworks/61"],["local_work_candidate",".../artworks/61"]]`。
  这是「保留旧证据、只提级本轮证据」的直接结果；下游只按 `kind` 判强度
  （`binding.js:105`）和取 `catalog_tag`（`repository.js:17–24`），绑定账户证据不展示
  等级列表，当前无行为影响。若日后需要去重，应在转换时按 `url` 过滤历史候选，
  不能恢复「合并后统一提级」。
- **W-02 · 全量首跑出现一条与本轮模块无关的拆除竞态。** 首跑
  `tests/integration/restore/809-restore-composite-download.test.js` 记为 `not ok`，
  但内层用例 `ok 1140`，失败原因是用例结束后异步活动触发
  `Error: database is not open` 的 unhandledRejection。该文件只 import
  `library/naming.js` 与 restore fixture，不触 identity／startup-discovery；
  单文件复跑 `1/1 pass`，洁净全量复跑 `2806 pass / 0 fail`。判为既有拆除竞态，
  不计入本轮回归（与 first-review-r6 对 736 的口径一致）。
- **W-03（沿用）** `startup-discovery.js` 的 `known` Map 仍由无 `ORDER BY` 的候选行构造；
  非本轮改动，本轮无新证据。

## 结论

R4-01 已按 `review-r4.md` 关闭：历史 `local_work_candidate` 不再被提级，独立复现由
失败转为通过，新用例对旧顺序可复现变红。R3-01／R3-02 与直接消费方未见回退。
定向 338/338、洁净全量 2806 pass／0 fail、体积 `CODE_COUNT=0`、四支校验器与需求包核查
均通过，候选指纹在审核前后一致。最高要求五项在本轮范围内成立；W-01—W-03 为非阻断观察。

CLOSING28_FIRST_R7: PASS
