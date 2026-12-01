# 一审（增量）：B12 M3 r14

**结论：W-01、F-06、W-02、W-03 全部闭合，fail=0。** 候选指纹与交付报告一致；r14 五条用例
5/5 通过，W-01／F-06 的关键用例在还原后的 r13 实现下独立复现为红；10 处「显式注入 present
闸」相对 r13 测试快照只有单行注入、无断言改动，F-08 的 SQLite 失败路径经「移除触发器即失败」
证明仍被真实执行；定向 167/167、全量串行 2403/2402/0/1；四条校验器 PASS、`CODE_COUNT=0`。

## 候选与范围

HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`。按 r12 的路径排序＋内容
散列算法复算，与 `m3-r14.md` 一致：

```text
FILE=1320 BYTES=6472163 SHA=dcddf0dc11e430d593ee7b07fc3b9a0f428b80d67431b5f28c8e6c151d86cfdf
```

`git status --short -- src tests` 共 133 行；本轮 9 个文件均为 `??`（2 个 `src`、6 个
`tests/unit/b12`、1 个 `tests/integration/b12`），与交付表一致：
`artist-rename.js`、`artist-existence.js`、`946-r14-gate-control.test.mjs`、
`946-r13-source-gate.test.mjs`、`946-r7-regressions.test.mjs`、
`946-r10-transaction-boundary.test.mjs`、`946-r11-port-unavailable.test.mjs`、
`946-production-injection.test.mjs`、`946-startup-autorename.test.mjs`。

本轮只核 `m3-r13-first.md` 的 W-01、F-06（越界观察）、W-02、W-03，以及为 W-01 连带调整的
10 处测试注入。

## 必核结论

| 必核项 | 结论 | 关键证据 |
|---|---|---|
| 1 无闸 → 全平台 `no_gate` | 通过 | `judgeSample` 入口唯一守卫；Y／D／P 三平台用例 5/5；还原 r13 实现后用例 1 红 |
| 2 P 对照独立性 | 通过 | 对照 UID 取自对照画师账号；同 UID 与仅目标账号均零请求＋`uncertain`；用例 4 旧实现红 |
| 3 测试连带调整未削弱 | 通过 | 10 处仅加单行 present 闸；F-08 去触发器即失败，证明 SQLite 失败路径仍执行 |
| 4 死导入零残留 | 通过 | `946-r13-source-gate.test.mjs` 的 `createPortPool`／`LIMITS`／`EVIDENCE` 已删，`rg` 退出码 1 |
| 5 回归 | 通过 | 定向 167/167；全量串行 2403/2402/0/1 |

### 1. 无闸 → 全平台 `no_gate`（W-01）

- `src/server/wiring/artist-rename.js:52-54`：`judgeSample` 入口先判闸，`!exists` 时所有平台
  立即返回 `{ verdict: 'uncertain', reason: 'no_gate' }`，不再进入任何 `present` 分支。
- `src/server/wiring/artist-rename.js:62-70`：P 的 absent 分支只保留 `exists(...)` 调用；
  r13 的 `if (!exists) return uncertain('no_gate')` 已删除，无第二处无闸判定。
- `src/server/wiring/artist-rename.js:75`：Y／D 分支只保留 `exists(...)` 调用；r13 的
  `if (!exists) return { verdict: 'present', name }` 已删除。
- 生产代码中 `renameArtistFolderWithIdentity` 的唯一调用点是 `artist-rename.js:117`，其前置
  `judgeSample` 对每个样本都执行；启动改名作业内没有第二个改名出口。
- 用例 1（`tests/unit/b12/946-r14-gate-control.test.mjs:54`）对 P／Y／D 三平台逐一断言
  `renamed=0`、`artist_uncertain`、目录 `Old`、身份零写入；当前候选 5/5 通过。
- 红态独立复现：按 r14 diff 反向还原 r13 实现（删入口守卫、恢复 P absent 与 Y／D 两处旧
  `if (!exists)`、删除同 UID 条件）后，同一测试文本得到 `tests 5 / pass 3 / fail 2`，用例 1
  `actual 1`（P 的 present observation 绕过闸改名），与 `D:/tmp/b12-m3-r14/red.tap` 一致。
- 用例 2（`:93`）在注入闸后断言 `renamed=1` 且 `gateCalls=0`，确认 P 已由反查判定 present 时
  复用 observation、不重复发闸请求；该用例不是红态用例，报告也未如此声明。

### 2. P 对照独立性（F-06）

- `src/server/identity/artist-existence.js:67-72`：对照有效性判定新增
  `target.platform === 'P' && String(controlArtist.uid) === String(target.uid)` 即
  `uncertain('control_unavailable')`；这是同 UID 的唯一判定点。
- 守卫位于 `:73` 的首口观测处理与 `:77-89` 的逐口探测之前，也在 `:90` 的 `control(...)`
  调用之前；同 UID 场景零探测、零对照请求。
- `src/server/wiring/startup-artist-rename.js:20-24`：对照 UID 只从
  `identityRepo.listAccounts(artist.id)` 的 `account_uid` 读取，没有目标 UID 回落路径；
  `:17` 按本地 `artistId` 排除目标画师。
- 用例 3（`:162`）：对照画师账号 UID 99，请求顺序 `['88','99']`，对照请求端口 7911，
  结果 `artist_absent`、目录 `Old`。
- 用例 4（`:177`）：对照账号 UID 88 与目标相同，请求 `[]`、`artist_uncertain`、目录 `Old`；
  还原 r13 实现后该用例红，实际请求 `88@7912`＋`88@7911`。
- 用例 5（`:191`）：库中只有目标账号（`controlArtist` 为 null），请求 `[]`、
  `artist_uncertain`、目录 `Old`；该用例在旧实现下同样成立，属负向回归守卫，不是红态用例。

### 3. 测试连带调整未削弱（10 处）

以 r13 测试快照 `D:/tmp/r13-oldcheck-a1` 为基线逐文件 diff，5 个文件的改动只有以下 10 行，
均为 `exists: async () => ({ verdict: 'present' })`，无断言或业务路径改动：

| 文件 | 注入点 |
|---|---|
| `tests/unit/b12/946-r7-regressions.test.mjs` | `:169`、`:202`、`:241`（`:138` 为基线既有） |
| `tests/unit/b12/946-r10-transaction-boundary.test.mjs` | `:82`、`:114`、`:156` |
| `tests/unit/b12/946-r11-port-unavailable.test.mjs` | `:306` |
| `tests/unit/b12/946-production-injection.test.mjs` | `:43` |
| `tests/integration/b12/946-startup-autorename.test.mjs` | `:71`、`:108` |

- 10 处用例的断言仍要求正向结果（`renamed=1`）或只有到达 renamer 才会出现的失败原因
  （`target_folder_exists`、`old_root_busy`、`temporary`），注入 present 闸是恢复原业务路径，
  不是放宽断言。
- F-08（`946-r7-regressions.test.mjs:211`）的 SQLite 失败路径仍被执行：复制当前 `src`／`tests`
  到临时目录，带触发器运行 F-08 为 1/1 通过；删除 `CREATE TRIGGER r7_current_name` 后同一用例
  失败于 `OldIdentity` 存在断言（`actual false / expected true`）。若注入 present 闸后未走到
  renamer，删触发器不会改变结果，故该失败证明 SQLite 事务路径仍被真实触发。
- 生产同构用例（`946-production-injection.test.mjs:43`）仍断言 `renamed=1` 且首个反查请求
  `egress={kind:'port',port:7912}`；注入闸只补齐前置条件，未改变该用例的被测面。

### 4. 死导入零残留（W-02）

`tests/unit/b12/946-r13-source-gate.test.mjs` 相对 r13 快照只删除了：

- `import { createPortPool } from '../../../src/server/platform/port-pool.js';`
- `import { LIMITS } from '../../../src/server/platform/limits.js';`
- `const EVIDENCE = {...};`

复核命令与输出：

```text
$ rg -n "createPortPool|LIMITS|EVIDENCE" tests/unit/b12/946-r13-source-gate.test.mjs
exit 1（零命中）
```

其余导入 `fs`、`path` 在用例 7 仍有引用；断言与用例未改。

### 5. W-03 报告锚点

`m3-r14.md` §4 的锚点逐条对当前文件核对，均正确：

| 表述 | r14 写的锚点 | 当前实际 |
|---|---|---|
| Y 分支 | `work-artist.js:87-96` | 87-96 |
| D 分支 | `work-artist.js:76-86` | 76-86 |
| P 响应名 | `work-artist.js:57-63` | 57-63 |
| 样本按来源分组 | `artist-rename.js:23-50` | 23-50 |
| 同站第二个 P UID | `artist-rename.js:39-46` | 39-46 |
| 闸的放行条件 | `artist-rename.js:52-76,101-107` | 52-76,101-107 |
| 选名 | `artist-rename.js:78-86,109` | 78-86,109 |
| 多口候选 | `artist-rename-startup.js:26-31` | 26-31 |
| 逐口探测 | `artist-existence.js:63-95` | 63-95 |
| 备用口名进入快照 | `artist-rename.js:106` | 106 |
| F-03 当前闸 | `artist-rename.js:52-76` | 52-76 |

报告 §1／§2 自用的当前锚点亦核对无误：无闸守卫 `artist-rename.js:52-54`、P absent 分支
`:62-70`、Y／D 只经 `exists` `:75`、对照独立性守卫 `artist-existence.js:67-72`、对照 UID 来源
`startup-artist-rename.js:20-24`、生产闸装配 `artist-rename-startup.js:21-42`、
`startup-artist-rename.js:34-53`。

### 6. 回归

| 命令 | 实际输出 |
|---|---|
| `node --unhandled-rejections=strict --test --test-reporter=tap tests/unit/b12/946-r14-gate-control.test.mjs` | exit 0，`# tests 5 / # pass 5 / # fail 0 / # skipped 0` |
| `node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | exit 0，`# tests 167 / # pass 167 / # fail 0 / # skipped 0` |
| `node --test --test-concurrency=1` | exit 0，`tests 2403 / pass 2402 / fail 0 / cancelled 0 / skipped 1 / duration_ms 372469.2922` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`（153 已实现／3 待依赖／6 未实现） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1815` |
| `node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-m3-r14/review-contract.json` | `SNAPSHOT modules=443 seq=252/2 missing=0 state=20` |
| 12 类代码后缀、`Length -gt 20000` | `CODE_COUNT=0` |
| `node D:/tmp/b12-m3-r13/fp.cjs` | `FILE=1320 BYTES=6472163 SHA=dcddf0dc…86cfdf` |

唯一 skip 为既有环境相关用例
`r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过）`
（`D:/tmp/b12-m3-r14/serial-final.tap:1897`），与本轮改动无关。

## 阻断

无。

## 警告

无。

## 范围外观察（不计 warn）

- `946-r13-source-gate.test.mjs` 用例 7 仍只钉 `precheck`／`preflight`／`reversePort`／
  `workArtistSource` 四词；r13 建议并入的 `onProbe`／`probe.observation` 零残留仍由 `rg` 与代码
  阅读取证，尚无回归用例钉住。不在 r14 派单范围，未计 fail。
- `confirmArtistAbsence` 的同 UID 守卫位于目标备用口探测之前，因此「对照同 UID＋目标备用口
  present」会落 `uncertain` 而不是 `present`。这是保守行为，与派单「同 UID 时零请求、uncertain」
  一致；生产链的 `judgeSample` 在 observation present 时已短路，不经过该分支。

## 取证脚本与日志

- 候选指纹：`node D:/tmp/b12-m3-r13/fp.cjs`，输出见上表。
- 旧实现红态独立复现：`D:/tmp/r14-redcheck-20261201`（当前 `src`＋r14 测试副本，按 r14 diff
  反向还原 `artist-rename.js`／`artist-existence.js`），命令
  `node --unhandled-rejections=strict --test --test-reporter=tap tests/unit/b12/946-r14-gate-control.test.mjs`，
  结果 `pass 3 / fail 2`（用例 1、4 红）。交付方 `D:/tmp/b12-m3-r14/red.tap` 为同一失败面。
- F-08 非空转复核：`D:/tmp/r14-f08check-20261201`（当前 `src`／`tests` 副本）；带触发器
  `--test-name-pattern "F-08"` 为 1/1 通过，删除触发器后失败于 `OldIdentity` 存在断言。
- 全量串行日志：本轮 `node --test --test-concurrency=1` 实跑；交付方日志
  `D:/tmp/b12-m3-r14/serial-final.tap` 末行同值。

M3_R14_FIRST_END: closed=4/4 fail=0 warn=0
