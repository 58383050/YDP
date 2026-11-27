# B05 方案范围变更提案 r1（R03 正式登记）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**；超限只能按功能边界拆分，禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

## 1. 变更性质与理由

M1 施工产出两件方案文件清单外的路径（`src/server/crawl/startup.js`、`tests/integration/waterfall/_waterfall-fixture.js`），此前仅在整改报告 `m1-fix-r2.md` §R03 内以文字提案，一审 r3 §R03 判定：**「方案范围变更的正式提案而不是报告自述」未成立，方案文件零变更**（`PLAN_LITERAL_HITS=0`）。二审 r1 亦明写此类变更「需另经内容层方案范围变更审查，不能仅改交活报告声称清单一致」。

本提案把两条路径正式登记进方案本体（§3.1 新增一行、§3.1 折回量化注、§14.2 新增一行），使**方案清单与实际交付面单一表示**；折回不可行的量化前提改用可复算口径（§4），不引用任何历史口算数字（含本席此前报告的数字，一律作废）。

## 2. 影响的两条路径

| # | 路径 | 实测字节 | 变更前方案登记 | 变更后方案登记 |
|---|---|---:|---|---|
| 1 | `src/server/crawl/startup.js` | 1317 | 无（`grep startup` 0 命中） | §3.1 模块表新增一行＋§3.1 折回量化注 |
| 2 | `tests/integration/waterfall/_waterfall-fixture.js` | 4631 | 无（`grep _waterfall-fixture` 0 命中） | §14.2 测试与 fixture 逐文件清单新增一行 |

变更落点共四处（整改 r1 增补第四处）：上表两行 ＋ §3.1 表后「折回不可行」量化注 ＋ **§3.1 合计行口径同步**（「合计服务端 20 文件」→「合计服务端 21 文件（四新域 20 ＋ 既有 crawl 域拆出 1）」——新增行使表内行数变 21，合计行不同步即同一事实两处表示且互斥；`:16` 的「四域＝20 文件」仍为真，不动）。

## 3. 逐条四要素（职责／预算／调用方／组合根预拆）

### 3.1 `src/server/crawl/startup.js`（1317 B）

- **职责**：启动轮登记与恢复编排（seq 614/616/248/619/621/628/631）——唯一开轮位 `register()`（仅启动触发）、复用未关闭轮次批次身份、进行中任务不重复创建、中断任务按已持久化进度回队、重扫队列恢复且顺序不变、启动恢复经既有单一 `crawl-changed` SSE 发一次提示（§5.2／§11 P9，无第二事件类）。
- **预算**：实测 1317 B（≤20000 B，余量 18683 B）。
- **调用方**：`main.js` 组合根构造（依赖 `db`／`rounds`／`identityRepo`／`scheduler`／`queue`／`publish` 全部经注入）；启动链调用 `register()`（`main.js` `server.listen` 回调内，与 `startupRefresh.startRound()` 同链）；内部依赖 `scope.js#decideFetchMode`（既有导出）。
- **组合根预拆**：折回不可行——折回后 `FOLDED_MAIN=20056 B`，**超限 56 B**（§4 可复算口径）。20 KB 为硬上限、禁压缩，故按功能边界拆出域内文件：组合根只保留构造接线与启动链调用，启动编排职责整体归域内，依赖单向 `main → startup → scope/注入依赖`。

### 3.2 `tests/integration/waterfall/_waterfall-fixture.js`（4631 B）

- **职责**：B05 集成夹具——临时真库（`migrate` 全量至 016）＋既有域工厂真装配（与组合根同型：identity/library/crawl/gates/priority/waterfall repository/view/ui-prefs）＋ `seed` 播种器（artist/round/release/work/localFile）；642 写入链用例的生产构造链在 `view.test.js` 内经假站点真 HTTP 走 `adapter → recordFetcher → backfill → admission` 唯一写库，**不在本夹具直插 `work_source`**。
- **预算**：实测 4631 B（≤20000 B，余量 15369 B）。
- **调用方**：四件 T/I 测试 import——`view.test.js`／`sort-key.test.js`／`routes.test.js`／`prefs-restart.test.js`（`grep -rln "_waterfall-fixture" tests/` 实测 4 件）。
- **组合根预拆**：不适用——测试夹具不进产品组合根；超限预拆边界＝按「装配／播种」拆 `_waterfall-fixture-seed.js`（当前 4631 B，不触发）。

## 4. 折回复算（可重跑步骤＋输出原文）

折叠方式（与一审 r3 §R03 同型，三条）：

1. **组合根调用点内联**：`main.js` 的 `createCrawlStartup({...})` 工厂调用改为组合根内联 `{ register() {...} }`（`register` 体用组合根既有标识符 `crawlRounds`／`repo`／`crawlScheduler`／`crawlQueue`／`publishCrawl`／`db`）；
2. **`decideFetchMode` 并入既有 `./crawl/scope.js` 导入行**（该函数本就定义并导出于 `scope.js`，折回不新增 `scope.js` 内容、不改其字节）；
3. **去掉 `main.js` 新加的两行折回说明注释**。

复算脚本 `D:/tmp/b05-fold-check.cjs`（全文如下，锚点式替换、命中数≠1 即 `ANCHOR_FAIL` 退出；只读 `src/`，产物仅写 `D:/tmp/b05-fold-check-main.mjs`，`node --check` 验语法）：

```javascript
// B05 R03 折回可行性复算（可重跑；一审 r3 §R03 O-r3-1 的可复算口径）。
// 折叠方式（与一审 r3 §R03 同型）：
//   ① 组合根调用点内联：main.js 的 createCrawlStartup({...}) 工厂调用改为
//      组合根内联 { register() {...} }（register 体用组合根既有标识符）；
//   ② decideFetchMode 并入既有 ./crawl/scope.js 导入行（该函数本就定义于 scope.js，
//      折回不新增 scope.js 内容、不改其字节）；
//   ③ 去掉 main.js 新加的两行折回说明注释。
// 只读 src/；折叠产物仅写 D:/tmp/b05-fold-check-main.mjs；不触碰仓库任何文件。
const fs = require('fs');
const { execFileSync } = require('child_process');
const REPO = 'd:/program files/tools/codeg-YDP';

const main = fs.readFileSync(REPO + '/src/server/main.js', 'utf8');
const scope = fs.readFileSync(REPO + '/src/server/crawl/scope.js', 'utf8');
if (/\r/.test(main)) { console.error('CRLF_FOUND'); process.exit(1); }

const ORIG_MAIN = fs.statSync(REPO + '/src/server/main.js').size;
const STARTUP = fs.statSync(REPO + '/src/server/crawl/startup.js').size;

function replaceOnce(text, from, to, tag) {
  const parts = text.split(from);
  if (parts.length !== 2) { console.error('ANCHOR_FAIL: ' + tag + ' hits=' + (parts.length - 1)); process.exit(1); }
  return parts.join(to);
}

let out = main;
// ② scope 导入行并入 decideFetchMode（前提自证：该函数确由 scope.js 导出）
if (!scope.includes('export function decideFetchMode')) { console.error('ANCHOR_FAIL: scope-decideFetchMode'); process.exit(1); }
out = replaceOnce(out,
  "import { isManaged } from './crawl/scope.js';",
  "import { decideFetchMode, isManaged } from './crawl/scope.js';",
  'scope-import');
// ③ 删 startup.js 导入行
out = replaceOnce(out,
  "import { createCrawlStartup } from './crawl/startup.js';\n",
  '',
  'startup-import');
// ③ 删 main.js 新加的两行折回说明注释
out = replaceOnce(out,
  '// 启动轮登记与恢复编排（B04 seq 614/616/621/628/631）：组合根字节已满，经 R03 字节测算\n// 折回不可行，保留域内文件 crawl/startup.js（方案范围变更见 artifacts/B05/construction-plan.md §3.1）。\n',
  '',
  'fold-comments');
// ① 工厂调用点内联（8 行 → 15 行；register 体同 startup.js，标识符换组合根既有绑定）
out = replaceOnce(out,
  "const crawlStartup = createCrawlStartup({\n  db,\n  rounds: crawlRounds,\n  identityRepo: repo,\n  scheduler: crawlScheduler,\n  queue: crawlQueue,\n  publish: publishCrawl,\n});\n",
  [
    'const crawlStartup = {',
    '  register() {',
    '    const round = crawlRounds.ensureStartupRound();',
    "    for (const row of db.prepare('SELECT artist_id FROM artist_fetch_scope').all()) {",
    '      const accounts = repo',
    '        .listAccounts(row.artist_id)',
    '        .map((a) => ({ platform: a.platform, accountUid: a.account_uid, firstFullDone: a.first_full_done }));',
    '      crawlScheduler.ensureTask({ roundId: round.id, artistId: row.artist_id, scope: decideFetchMode(accounts[0]) });',
    '    }',
    '    crawlScheduler.recover();',
    '    crawlQueue.recover();',
    "    publishCrawl({ kind: 'startup-recover' });",
    '    return round;',
    '  },',
    '};',
  ].join('\n') + '\n',
  'inline-call');

fs.writeFileSync('D:/tmp/b05-fold-check-main.mjs', out);
const FOLDED_MAIN = Buffer.byteLength(out, 'utf8');
console.log('ORIG_MAIN=' + ORIG_MAIN);
console.log('STARTUP=' + STARTUP);
console.log('FOLDED_MAIN=' + FOLDED_MAIN);
console.log('OVER_20K=' + (FOLDED_MAIN - 20000));
try {
  execFileSync(process.execPath, ['--check', 'D:/tmp/b05-fold-check-main.mjs'], { stdio: 'pipe' });
  console.log('SYNTAX_OK');
} catch (e) {
  console.log('SYNTAX_FAIL');
  process.exit(1);
}
```

实跑输出原文（2026-11-15 整改 r1 重跑，工作目录＝仓库根；产物 `D:/tmp/b05-fold-check-main.mjs` 与一审 r3 §R03 的折叠产物 `D:/tmp/b05-fold-main.js` 经 `cmp` **逐字节相同**）：

```text
$ node D:/tmp/b05-fold-check.cjs && cmp D:/tmp/b05-fold-check-main.mjs D:/tmp/b05-fold-main.js && echo FOLDED_IDENTICAL_TO_REVIEWER
ORIG_MAIN=19906
STARTUP=1317
FOLDED_MAIN=20056
OVER_20K=56
SYNTAX_OK
FOLDED_IDENTICAL_TO_REVIEWER
```

即折回后 `FOLDED_MAIN=20056 B`，**超限 56 B**，与一审 r3 §R03 独立复算值（20056／56）一致。结论：折回不可行（超硬上限且禁压缩），`crawl/startup.js` 保留为域内文件、按 §3.1 登记。

`ORIG_MAIN` 是随当前树的快照值：整改 r1 的 N1 把 `main.js` 折回说明注释换为指向方案（去掉报告文件名），该注释折回时被删除，故 `FOLDED_MAIN`／超限值不变，仅 `ORIG_MAIN` 由提案 r1 时点的 19888 变为 19906（+18，即新旧行 269 的字节差）。本节实跑为唯一权威口径。

## 5. 对五项最高要求逐条自证

1. **功能完整**：本提案只做范围登记，不改任何 seq 的义务段与验收断言；§7 153 行、§9 六里程碑未动（自检见 §6，`rows=153 uniq=153`／`UNION 153 OVERLAP 0`）。两条路径承载的 seq（`startup.js` → 614/616/248/619/621/628/631；fixture → M1 T/I 用例的装配载体）在方案内现有权威登记，证据归属不丢。
2. **模块化**：`startup.js` 是按功能边界拆出（组合根字节满＋折回复算 `FOLDED_MAIN=20056` 超限 56 B，禁压缩），非压缩、非代码生成绕过、非上调阈值；两件实测 1317／4631 B 均 ≤20000 B。依赖单向：`main → startup → scope/注入依赖`；fixture 只被 4 件 T/I import，不进产品依赖图。
3. **禁止补丁套补丁**：登记不是旁路——方案清单与实际交付面收成单一表示（变更前 `PLAN_LITERAL_HITS=0` 是清单失真，不是新增第二实现）；不新建兼容层、不用报告自述替代方案本体。登记的职责即文件现有职责，无覆写链。
4. **禁止给不存在的东西加判定**：登记的是已存在、有真实调用方的文件（`startup.js` 被 `main.js` 组合根构造并经启动链调用；fixture 被 4 件 T/I 实测 import），不为未来可能预置任何公开面或预拆文件（预拆边界只写触发条件，不预建）。
5. **必须留下良好的修改空间**：两条路径各占一行登记，职责／预算／调用方单一表示；折回数字以 §4 脚本实跑为唯一来源（§3.1 注引用同值，脚本全文随提案自含，任何人可重跑复核）；后续若 `startup.js` 职责增减只改 §3.1 一行，不牵涉其他章节。

## 6. 方案落点核对与自检（实跑输出）

方案共动四处：§3.1 模块表新增 `server/crawl/startup.js` 行；§3.1 表后新增「折回不可行（量化依据）」注（指向本提案）；§14.2 fixture 清单新增 `_waterfall-fixture.js` 行；§3.1 合计行口径同步 20→21（整改 r1 增补的第四处落点，见 §2）。§7／§9／其余章节零变更。

```text
$ node D:/tmp/b05-plan-check.cjs
§7 rows(seq-首列)= 153 uniq= 153
子项计数 B05-01=53 B05-02=35 B05-03=18 B05-04=15 B05-05=15 B05-06=11 B05-07=3 B05-08=3 total= 153
MISSING_IN_PLAN 0
EXTRA_IN_PLAN 0
DUP 0
SHORT_ROWS 0

$ node D:/tmp/b05-plan-milestones.cjs
M1 claim=39 expand=39
M2 claim=25 expand=25
M3 claim=41 expand=41
M4 claim=18 expand=18
M5 claim=28 expand=28
M6 claim=2 expand=2
UNION 153 SUM_EXPAND 153
OVERLAP 0
M_NOT_IN_S7 0
S7_NOT_IN_M 0

$ node D:/tmp/b05-fp.cjs          # src/tests 未被本提案触碰
FILE=375 BYTES=24853
SHA=703c6750d65975752b8ff4707befe1e4db4255bd54a91479f10c17279506d32e

$ sha256sum artifacts/B05/rule-table.md && wc -c artifacts/B05/rule-table.md
b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195  artifacts/B05/rule-table.md
102100 artifacts/B05/rule-table.md

$ wc -c artifacts/B05/construction-plan.md && sha256sum artifacts/B05/construction-plan.md
144606 artifacts/B05/construction-plan.md
65dcd45deea6eeb1ee99ae01e0a910bde10bcabe481b522c3202b0967868a757  artifacts/B05/construction-plan.md
```

（提案 r1 时变更前 143224 B／`484d5c4b…`、三处登记后 144606 B／`65dcd45d…`；整改 r1 合计行同步后 **144652 B**／`ac78309e…`。）

**衔接事项（不在本提案内，属后续施工/整改动作）**：`main.js:268-269` 注释仍写「方案范围变更提案见 m1-fix-r2.md R03」（一审 O-r3-3）；本提案落地后该指针已失效，应随 R03 闭环的施工整改改为指向方案 §3.1 登记行——改产品代码不属方案作者席本轮范围，留待主控派单。

PLAN_CHANGE: 2/2
