# CLOSING-28 独立一审 r9

B02 · seq 1098。基线为 `artifacts/closing-28/review-r6.md` 的 R6-01，整改依据为
`artifacts/closing-28/rem-r8.md`。本轮复核 R6-01、本轮 Diff（证据身份口径统一到
`binding.js`）及直接消费方，并按派单跑定向、全量、体积、四支校验器、需求包核查与
最高要求五项。运行环境 Node `v24.21.0`，临时 SQLite 图库与进程内环回 HTTP 取证。

## 一、候选与差异范围

候选为 `HEAD=92214ece13802eb25fad7ebfe6f5383300ab1670` 加当前工作树。`src/`、`tests/`
相对 HEAD 共 20 个改动或新增文件（12 个 M、8 个 ??）。按路径字典序排序、以 LF 拼接
「文件 SHA-256 空格 路径」所得 SHA-256 为
`b59b75d8d32e35ad970046e2c1d0ad7395ad5afa5b18e1d2411270ace57b1f3c`。

相对 `review-r6.md` 记录的候选，本轮只有两件产品文件更新、新增一件用例：

| 文件 | r6 SHA-256 前缀 | r9 SHA-256 前缀 | 本轮差异 |
| --- | --- | --- | --- |
| `src/server/identity/binding.js` | —（r6 未单列） | `78cb16a90e98` | `:177–195` 新增私有 `evidenceIdentity`，`mergeEvidence` 改用它去重 |
| `src/server/identity/startup-discovery.js` | `2668632a1c90` | `80827a7626ff` | `:24–31` 的 `promoteEvidence` 删除自建身份键，改为复用 `mergeEvidence`；`:102` 调用点不变 |
| `tests/integration/identity/1098-c28-local-work-promotion.test.mjs` | `546eec2877a4` | `546eec2877a4` | 未改（R5-01/C28-10 用例原样） |
| `tests/integration/identity/1098-c28-shared-target-backlinks.test.mjs` | 无 | `a664756eb46f` | 新增 R6-01 用例，3,189 B |

`rg -n "workId" src` 显示带 `workId` 的证据只由
`startup-discovery.js:52`（`source`、`workId`、`url`）产生；其余证据
（`catalog_tag`、`homepage_link`、`cross_link`）不带 `workId`。身份口径因此只有
`binding.js:179–185` 一处。

## 二、R6-01 · 不同本地作品共用目标 URL 时均保留已核实回链

**实现路径。** `binding.js:179–185` 的私有纯函数 `evidenceIdentity(item)`：

- 带 `workId` 的作品回链身份＝`source + workId + url`；
- 其余证据身份＝`kind + url`。

`binding.js:188–195` 的 `mergeEvidence` 按该身份去重，同一作品同 URL 只保留先出现的
一条。`startup-discovery.js:27–31` 的 `promoteEvidence(current, historical)` 把本轮
候选转成 `local_work_author` 放在前面，再交 `mergeEvidence` 合并旧证据：同作品旧
`local_work_candidate` 因身份相同被淘汰，不同作品（Y/71 与 Y/72）因 `workId` 不同各自
保留。`:102` 是唯一调用点，绑定仍经 `autoAssociate → writeBinding` 唯一写入路径。

**独立复现（`review-r6.md` 原脚本，标准输入运行）。** 当前候选退出 0，实际输出：

```text
{"prior":[["local_work_candidate","Y","72","/artworks/61"]],
 "after":[["local_work_author","Y","71","/artworks/61"],
          ["local_work_author","Y","72","/artworks/61"],
          ["local_work_author","Y","73","/artworks/62"]],
 "requests":["/ajax/illust/61","/ajax/illust/62"],
 "tasks":["full_history"]}
# tests 1 / pass 1 / fail 0，退出 0
```

Y/71 与 Y/72 两个不同本地作品共用 P/61，两条 `local_work_author` 均在
`account.binding_evidence` 中；Y/73→P/62 也在；无 `local_work_candidate`。数据库列与
`bindingEvidence` 读路径一致，画师 `confirmed`、入抓取集合、登记一条 `full_history`
任务，同一 Pixiv 作品只请求一次。

**红态敏感性（独立）。** 用 `node:module` 的 `registerHooks` 仅在进程内把
`mergeEvidence` 还原为 r7 的 `kind + url` 去重（`rem-r8.md` 记录的前置改法），同一
`review-r6.md` 探针实得：

```text
actual: [["local_work_candidate","Y","72","/artworks/61"]]
expected: [["local_work_author","Y","72","/artworks/61"]]
# tests 1 / pass 0 / fail 1，退出 1
```

新增用例在还原前置 `mergeEvidence` 后同样变红（失败点
`1098-c28-shared-target-backlinks.test.mjs:52`，`# pass 0 / # fail 1`，退出 1）。
两条路径共同证明该用例捕获的是 R6-01 的身份口径，而不是空断言。

**用例断言。** `1098-c28-shared-target-backlinks.test.mjs`：

- `:34` 第一轮仅 Y/72→P/61 留待审；
- `:44–47` 第二轮绑定 P/610，`binding_evidence` 列与 `bindingEvidence` 读路径一致；
- `:52–56` `local_work_author` 恰为 Y/71→/61、Y/72→/61、Y/73→/62 三条；
- `:57` `local_work_candidate` 为零条；
- `:59–60` 同一 Pixiv 作品只请求一次；
- `:62–69` 画师 `confirmed`、入抓取集合、登记一条 `full_history` 任务。

## 三、R5-01、C28-10 与直接消费方

- **R5-01 未回退。** `1098 R5-01 a rechecked local work keeps one verified backlink
  instead of a duplicate candidate` 通过；Y/71 只剩一条 `local_work_author`，无重复旧候选。
- **C28-10 未回退。** `1098 C28-10 a historical local-work candidate is not promoted by
  a homepage-link binding` 通过；未再核实的 Y/71 旧候选保持 `local_work_candidate`，
  画师维持 `pending_identity`，抓取范围与任务为空。
- **直接消费方。** `binding.js:105` 只读 `kind` 判强证据；`:162` 把合并后的证据写入
  账号行；`:170` 按 `verifiedLocalWork` 决定确认与入集合。`repository.js:23–24` 编解码
  证据数组、`:175` 落库、`:180–182` 读回；`conflicts.js:19` 只把该数组作为展示用归属
  证据。合并结果多出一条同 URL 不同 `workId` 的已核实回链，消费方按数组原样处理，
  未见分组键或判定逻辑变化。

## 四、最高要求五项

1. **功能完整 · 本轮范围通过。** R6-01 有 `文件:行`
   （`binding.js:179–195`、`startup-discovery.js:27–31,102`）、用例名
   （`1098 R6-01 distinct local backlinks sharing a target Pixiv URL keep both verified
   works`）与独立红绿输出三样证据；R5-01、C28-10 同集通过；seq 1098 归属与 30 件
   用例未丢。
2. **模块化 · 通过。** `evidenceIdentity` 是模块私有纯函数（证据项→字符串键，不读写
   外部）；无新导出、无新 import 边、无 `extends`、无模块级可变状态。`mergeEvidence`
   仍是证据合并的唯一实现，`promoteEvidence` 改为复用而非复制身份键。领域用例不触 UI；
   `binding.js` 17,071 B、`startup-discovery.js` 16,710 B、新用例 3,189 B，均 < 20,000 B。
3. **禁止补丁套补丁 · 通过。** 没有新增旁路、覆写或兼容层；「什么算同一条证据」由
   两处（`promoteEvidence` 的过滤键与 `mergeEvidence` 的去重键）收敛为
   `binding.js` 一处权威实现；绑定写入仍只经 `autoAssociate → writeBinding`。
4. **禁止给不存在的东西加判定 · 通过。** 新身份键只作用于真实存在的 `workId` 证据；
   非作品证据走原有 `kind + url` 分支，无不可达分支、无“以后可能”回退、无新公开面。
   R5-01 与 C28-10 两条既有用例证明两个分支都真实可区分。
5. **修改空间 · 通过。** 作品回链身份原先在 `startup-discovery.js` 与 `binding.js`
   各表示一次，本轮收敛到 `binding.js` 一处；后续调整身份只需改一个函数，调用点无需
   同步改动。上一轮 W-01（`promoteEvidence` 内身份模板出现两次）随之关闭。

## 五、独立门禁

| 门禁 | 实际输出 |
| --- | --- |
| 新增 R6-01 + R5-01 + C28-10 三件 | `# tests 3 / # pass 3 / # fail 0 / # skipped 0`，`duration_ms 2530.8474`，退出 0 |
| 定向命令（见下） | `tests=340 pass=340 fail=0 cancelled=0 skipped=0 duration_ms=150433.9565`，退出 0 |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests=2809 pass=2808 fail=0 cancelled=0 skipped=1 duration_ms=788450.0854`，退出 0。跳过项为 `ok 2207 - r5 B1 监听不过：…（全部候选口被外部占用时环境不可构造，跳过） # SKIP`，与 r6 同一环境用例 |
| `src/`、`tests/` 按 pre-commit 代码后缀检查 `Length -gt 20000` | `CODE_TOTAL=1442`、`CODE_COUNT=0`；最大 `tests/integration/waterfall/view.test.js` 19,926 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS S6 后发需求对应 — 19 条`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B02` | `未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4`、`PASS BATCH-TABLE B02`，退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true`，退出 0 |
| `git diff --check -- src tests` | 无输出，退出 0 |
| `node tools/check-dispatch.mjs artifacts/closing-28/dispatch-first-review-r9.md` | `OK`（11 行），退出 0 |
| `node tools/export-contract.mjs --seqs 1098`（输出落临时目录） | `modules=486 seq=274/1 missing=0 state=28`；`seqTests["1098"]=30`（r6 为 29，本轮新增 1 件）；`stateHolders=28`，退出 0 |

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' 'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs 'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' 'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*' 'tests/unit/b12/946-*.test.mjs' 'tests/unit/b12/832-*.test.mjs'
```

## 六、观察（非阻断）

- **O-01 · `addLinkCandidate` 仍局部按 `kind + url` 去重。**
  `startup-discovery.js:184–189` 对链接线索做入队去重，与 `evidenceIdentity` 的非作品
  分支同一口径，不冲突；该逻辑为 r7 既有、本轮未改，不影响 R6-01 行为。若日后统一
  证据身份入口，可一并收敛。
- **O-02 · `review-r6.md` 的 r5 还原脚本已不适用于当前代码。** 该脚本的替换锚点绑定
  r7 的 `promoteEvidence` 块，r8 改写后哈希断言不命中（实得
  `05c0e53a…`，非候选缺陷）。本轮改用 `rem-r8.md` 记录的前置 `mergeEvidence` 还原
  复现红态，结论等价。

## 结论

R6-01 已按 `review-r6.md` 关闭：作品回链身份统一为
「`workId` 证据按 `source + workId + url`、其余按 `kind + url`」，Y/71 与 Y/72 共用
目标 P/61 时两条 `local_work_author` 均保留，同作品旧 `local_work_candidate` 不再重复
写入；R5-01 与 C28-10 行为不变。新增用例在前置 `mergeEvidence` 下可复现变红，当前
候选转绿。定向 340/340、全量 2808 pass／0 fail、体积 `CODE_COUNT=0`、四支校验器、
需求包核查与派单校验均通过。最高要求五项在本轮范围内成立；O-01、O-02 为非阻断观察。

CLOSING28_FIRST_R9: PASS
