# 一审（增量）：B12 M3 r13

**结论：F-01…F-05 全部闭合，fail=0。** 候选指纹与交付报告一致；七条新用例对旧实现 7/7 失败、对当前候选 7/7 通过；定向 162/162、全量串行 2398/2397/0/1；四条校验器 PASS、`CODE_COUNT=0`。另记 3 条非阻断警告（W-01 无闸组合的静默放行、W-02 新用例死导入、W-03 报告行号锚点偏移）。F-06 不在本轮派单范围，仍可复现，单列说明，不计入本轮 fail。

## 候选与范围

基线 `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`。按 r12 的路径排序＋内容散列算法复算，与 `m3-r13.md` 一致：

```text
FILE=1319 BYTES=6464673 SHA=a0cefd0b67850e9716a9a69466e27a31521600ebc50fe91f58ea33ea825df2d2
```

改动面按 mtime 核对（2026-12-01 04:18—04:38），与交付表 13 个文件一致，窗口内无其他 `src/`、`tests/` 文件改动：`artist-rename.js`、`artist-rename-startup.js`、`artist-existence-control.js`、`startup-artist-rename.js`、`artist-existence.js`、`work-artist.js`、`pixiv-user-verdict.js`、`port-pool.js`、`946-r13-source-gate.test.mjs`、`946-r7-regressions.test.mjs`、`946-work-artist-reverse.test.mjs`、`946-artist-existence.test.mjs`、`946-r8-first-port.test.mjs`。`port-pool.js` 相对 HEAD 的大段 diff 是此前轮次既有改动；据交付报告，本轮对该文件只改了 `EXISTENCE_PORT_COUNT` 处的一行注释（该导出与 `existencePorts` 函数 r8 已落地）。

本轮只核 `m3-second-r3.md` 的 F-01…F-05，以及重写后的直接消费方：`startArtistRenameAtStartup`、`createStartupArtistRenameWiring`、`createArtistExistenceWiring`、`createArtistRenameLookup`、`confirmArtistAbsence`。

## 必核结论

| 必核项 | 结论 | 关键证据 |
|---|---|---|
| 1 按来源判定 | 通过 | 单站冲突才 `uncertain`；跨来源分别过闸后按名称序选名 |
| 2 闸先于选名 | 通过（生产链） | YWiki 胜出仍先查 Y 站存在性；生产组合根恒注入闸 |
| 3 多口候选 | 通过 | 原口无条件首位，最多 5 口；P 首口不重发；六口只查 5 个不同口 |
| 4 备用口 present 带名 | 通过 | 名进入 `sources` 快照并完成改名，不再落 `no_known_source` |
| 5 F-05 清理 | 通过 | 六个死契约零残留，无新增死导出 |
| 6 七条用例红/绿 | 通过 | 旧实现 0/7，当前 7/7；两处调整不改变旧实现必败事实 |
| 7 回归 | 通过 | 定向 162/162；全量 2398/2397/0/1 |

### 1. 按来源判定（F-02）

- `src/server/wiring/artist-rename.js:23-50` 以 `work.source` 分组，P 与 Y／D 各自保留样本；P 站第二个不同 UID 在 `:39-43` 返回 `artist_uncertain`；同站多名在 `:53` 返回 `uncertain`。
- 旧代码的「P＋非 P 即整批 `artist_uncertain`」前置拒绝已删除；`artist-rename.js:55-75` 逐来源过闸，`:101-108` 只有全部 present 才进入选名。
- 用例 1（`tests/unit/b12/946-r13-source-gate.test.mjs:59`）实得 `resolved=['P:101','Y:201']`、`judged=['Y']`、`renamed=1`、目录 `NewY`。
- 用例 2（`:93`）实得 `resolved=['P:101','P:102']`、`judged=0`、`artist_uncertain`、目录 `Old`。
- 独立探针 `mixedSources` 实得 `renamed=1`、`sources={"y":"Current",...}`；`distinctPidsDistinctUids` 实得 `artist_uncertain`（请求 `user/88`、`user/89` 后保留 `Old`）。

### 2. 闸先于选名（F-03）

- `artist-rename.js:55-75` 先按来源判定，`:78-86` 才调用 `resolveStandardName`；YWiki 只在快照里参与优先级，不参与放行。
- 用例 3（`:131`）实得 `judged=['Y']`、`renamed=0`、`artist_absent`、目录 `Old`。
- 独立探针 `yWikiBypass` 实得 `sources={"ywiki":"Wiki","y":null,...}`、`identity="Old"`、`renamed=0`；实际请求 `Current@7911`、`Current@7912`、`Control@7911`，未跳过 Y 站闸。
- 生产组合根 `src/server/wiring/startup-artist-rename.js:34-43` 恒建 `probe`＋`control`，`startArtistRenameAtStartup` 的 `existenceCheck` 非空；生产链无「无闸改名」路径。无闸组合的静默放行见 W-01。

### 3. 多口候选（F-01）

- `src/server/wiring/artist-rename-startup.js:26-37`：`ordered = [target.port, ...available.filter(≠target.port)]`，再 `slice(0, EXISTENCE_PORT_COUNT)`；`EXISTENCE_PORT_COUNT = 1 + LIMITS.MAX_ALTERNATE_PORTS`（`src/server/platform/port-pool.js:39`）。原口不在池列表时仍为首口。
- `src/server/identity/artist-existence.js:75-77` 以 `initialPort` 过滤同一口；P 反查已得的首口观测不重发。
- 用例 5（`:208`）实得 `probePorts=[7916,7911,7912,7913,7914]`、`length=5`、`artist_absent`（Y 原口 7916 在池列表外）。
- 用例 6（`:235`）实得 `probePorts=[7911,7912,7913,7914]`，与首口 7916 合计 5 个不同口，7915 未查。
- 独立探针 `pixivSixTargetPorts` 实得目标 UID 请求端口 `7916,7911,7912,7913,7914`，7915 无请求；`yOriginalOutsidePoolList` 实得 `id:201@7916` 两次＋`Current@7916`，`renamed=1`。

### 4. 备用口 present 带名（F-04）

- `src/server/identity/artist-existence.js:31-34` 在 present 时把 `body.body.name` 带出；`src/server/identity/work-artist.js:57-63` 的严格判定 observation 同样携带同一响应名；`artist-rename.js:106` 把 `verdict.name` 放入快照。
- 用例 4（`:159`）使用真实 `createArtistExistenceWiring`：原口 7911 absent、备用口 7912 返回 `200 + error:false + userId:"88" + name:"Current"`，实得 `renamed=1`、目录 `Current`、HTTP 仅 `[7912]`。
- 独立探针 `pixivRecoveredOnBackup` 实得 `sources={"p":"Current",...}`、`identity="Current"`、`renamed=1`；请求为反查 `user/88@7911`＋备用 `user/88@7912`，无第三次重复。

### 5. F-05 清理

- `rg -n "precheck|preflight|reversePort|workArtistSource" src/server/wiring/artist-rename.js src/server/wiring/artist-rename-startup.js src/server/wiring/artist-existence-control.js src/server/wiring/startup-artist-rename.js tests/unit/b12 tests/integration/b12` → 退出码 1，零命中。
- `rg -n "onProbe" src/server/identity/artist-existence.js src/server/wiring` → 零命中；`createArtistExistenceProbe` 的 `probe({platform,uid,name,egress})` 已无 `observation` 参数，`confirmArtistAbsence` 只经 `initial`／`initialPort` 传首口观测。
- `src/server/wiring/artist-existence-control.js:29` 只返回 `{probe, control, findControl}`；`startup-artist-rename.js:44-53` 不再转发 `preflight`；`pixiv-user-verdict.js:5` 的 `PIXIV_MISSING_BODY` 已收回模块内，`rg` 仅命中定义与测试本地常量。
- 新增面核对：`EXISTENCE_PORT_COUNT`、`existencePorts`、`resolveNames` 顶层 `port` 均有生产读者；未发现新增无调用方的公开导出。用例 7（`:266`）逐文件断言四个词零命中，并断言 wiring 对象无 `precheck`。

### 6. 七条新用例红／绿

绿态（当前候选）：

```text
$ node --unhandled-rejections=strict --test --test-reporter=tap tests/unit/b12/946-r13-source-gate.test.mjs
# tests 7 / # pass 7 / # fail 0 / # skipped 0
```

红态用旧实现快照重放同一份**当前测试文本**（快照 `D:/tmp/b12-m3-r12/mut1`；按 `artifacts/B12/m3-r12.md:75-84`，该副本相对 r12 基线只在 `artist-rename-startup.js` 带 W-04 的 `catch` 变异，本组用例不触该行；`D:/tmp/b12-m3-r13/red.tap` 另由真实基线采集）：

```text
# tests 7 / # pass 0 / # fail 7
1 actual []；2 actual []；3 actual []；4 actual 0（期望 1）
5 actual [7911,7912,7913,7914,7915]（期望 [7916,7911,7912,7913,7914]）
6 actual 含 7915（六口全查）；7 actual true（期望 false）
```

两处调整均已复核不改变旧实现必败事实：用例 2 期望收紧为 `['P:101','P:102']` 后旧实现仍为 `[]`；用例 7 改为字符串拼接后旧链文件仍含 `precheck` 等词，断言仍失败。红态失败均来自被测代码行为（`resolved=[]`、`renamed=0`、端口列表、文件文本），无导入错误或夹具错误。

### 7. 回归

| 命令 | 实际输出 |
|---|---|
| `node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | exit 0，`# tests 162 / # pass 162 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1` | exit 0，`tests 2398 / pass 2397 / fail 0 / cancelled 0 / skipped 1 / duration_ms 370418.9769` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`（153 已实现／3 待依赖／6 未实现） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1815` |
| `node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/r13-review-contract.json` | `SNAPSHOT modules=443 seq=252/2 missing=0 state=20` |
| `Get-ChildItem src,tests -Recurse -File`（12 类代码后缀，`Length -gt 20000`） | `CODE_COUNT=0` |
| `node D:/tmp/b12-m3-r13/fp.cjs` | `FILE=1319 BYTES=6464673 SHA=a0cefd0b…25df2d2` |

唯一 skip 为既有环境相关用例 `r5 B1 监听不过`（候选口全部被外部占用，环境不可构造），与本轮改动无关。

## 阻断

无。

## 警告（非阻断）

**W-01 · 无闸组合下 Y／D 静默放行。** `src/server/wiring/artist-rename.js:74` 在未注入 `exists` 时直接返回 `{verdict:'present', name}`；同一情形 P 在 `:61` 返回 `uncertain('no_gate')`。生产组合根 `createStartupArtistRenameWiring` 恒注入 `probe`＋`control`，故生产链不经过该分支；但 `createStartupArtistRename`／`startArtistRenameAtStartup` 是公开工厂，`tests/unit/b12/946-r11-port-unavailable.test.mjs:309-317` 的第二位画师正依赖该放行（在临时副本中把该行改为 `uncertain('no_gate')` 后，该用例失败；该副本定向 158/162，另 3 条为临时目录下的既有环境相关用例）。按生产组合根判定为警告；若二审把「不得有任何跳过路径」解释到模块级，此条应升级为 FAIL，建议下轮把闸改为必需依赖或统一落 `no_gate`。

**W-02 · 新用例死导入。** `tests/unit/b12/946-r13-source-gate.test.mjs:9-10` 导入 `createPortPool`、`LIMITS`，`:13-21` 声明 `EVIDENCE`，全文件无引用（`rg` 仅命中声明行）。属新增测试死面，建议删除。

**W-03 · 交付报告行号锚点偏移。** `m3-r13.md` §1.1 的 `work-artist.js:72-89`（Y 分支）实际 87-96、`:59-70`（D 分支）实际 76-86、`:53-60`（P 名）实际 57-63；§1.2 的 `artist-rename.js:10-51` 实际 23-50；§2 F-03 的 `artist-rename.js:90-108` 是旧实现范围，当前闸在 52-76。代码判定不受影响，但按「文件:行」证据口径应在报告定稿时更正。

## 范围外观察

- **F-06 仍复现，未计入本轮。** 探针 `pixivControlIsTargetUid` 实得 `artist_absent`；请求 `illust/101@7911`、`user/88@7911`、`illust/102@7911`、`user/88@7912`、`user/88@7911`（最后一次对照仍查目标同一 UID 88）。与 r3 F-06 描述一致，按派单范围不计入 closed/fail。
- 用例 7 只钉 `precheck`／`preflight`／`reversePort`／`workArtistSource` 四词；`onProbe` 与 `probe.observation` 的零残留由本轮 `rg` 与代码阅读取证，尚无回归用例钉住。建议下轮并入用例 7。

## 取证脚本与日志

- 独立探针：`D:/tmp/b12-m3-second-r3-probe.mjs`，SHA-256 `1d3b611d0cf4f754c890c3235b5a25f1ca524bb444eaf227ba23515615f6b5dc`（与 r3 二审同一份），命令 `node --unhandled-rejections=strict D:/tmp/b12-m3-second-r3-probe.mjs`，输出 `D:/tmp/r13-review-probe.jsonl`（SHA-256 `39b7e8e6cb9cb872aee7ad3e4196d0d3f85bb0e8adebb585216719acb795d3be`）。
- 旧实现红态：`D:/tmp/r13-oldcheck-a1`（r12 快照＋当前 `src`/`tests` 其余文件），输出 `D:/tmp/r13-review-old-impl.tap`。
- 全量串行日志：`D:/tmp/r13-review-serial.log`。

M3_R13_FIRST_END: closed=5/5 fail=0 warn=3
