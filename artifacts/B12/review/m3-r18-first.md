# 一审（增量）：B12 M3 r18

**结论：F-01…F-03 全部闭合，closed=3/3，fail=0，warn=3。** 候选为当前未提交工作区；HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`。`src/`、`tests/`、`tools/` 共 1357 个文件；r18 施工报告 `artifacts/B12/m3-r18.md` 列出的 11 个改动文件逐个 SHA-256 前 16 位全部命中（见 §1），候选与施工报告一致。受保护账目本轮未写：`fill.json` 86354 B / 06:02:15、`rule-table.md` 106203 B / 06:02:18、`debt.md` 5548 B / 11-30 17:49:36、`rulings.md` 25958 B / 12-01 00:31:32，与 r18 报告声明一致。

## 0. 范围与取证

- 只核 `artifacts/B12/review/m3-second-r6.md` 的 F-01…F-03；不判其他历史项，不把新增观察扩成阻断。
- 代码锚点逐行核对当前工作区；用 r6 附录 A 原探针复放 `FOREIGN_ABSENCE`、`STALE_LOCAL_FILE`、`FIELDS`，另写一组带断言的最小探针（真实 SQLite、真实 `createStartupArtistRenameWiring`、真实库扫描；站点正文与适配器边界用夹具）。
- 本轮只读仓库；除本报告外未写产品代码、测试、账目或既有报告；未提交。

## 1. 候选一致性

r18 报告列出的改动文件逐个复核，11/11 命中：

| 文件 | 字节 | SHA-256 前 16 位 |
|---|---:|---|
| `src/server/wiring/artist-rename.js` | 8039 | `195a712624447ef9` |
| `src/server/platform/works/artist-unavailable.js` | 1833 | `bc439205e80cb0b0` |
| `src/server/identity/artist-existence.js` | 5267 | `f5ace3663bd5de4e` |
| `src/server/identity/work-artist.js` | 4181 | `30dbef69063e285f` |
| `src/server/identity/artist-rename-service.js` | 1579 | `25ed0e3fc72e6f42` |
| `src/server/platform/pixiv-user-verdict.js` | 1500 | `452b52643b5b192f` |
| `tests/unit/b12/946-r18-absence-identity.test.mjs` | 7922 | `aacd98ac7e6875b8` |
| `tests/unit/b12/832-r18-presence-sample.test.mjs` | 3841 | `87cbbe5b99830823` |
| `tests/unit/b12/946-r18-fields.test.mjs` | 3630 | `e20742522eba740d` |
| `tests/unit/b12/946-r17-closures.test.mjs` | 12050 | `9b26795e3a295e80` |
| `tests/unit/b12/946-work-artist-reverse.test.mjs` | 4459 | `3d0ee6cade39c6d8` |

## 2. 必核结论

| 必核项 | 结论 | 关键证据 |
|---|---|---|
| F-01 缺失结论与被写入行同一绑定；外来 UID 零写入 | 通过 | `artist-rename.js:54-67,129-131`；`artist-unavailable.js:11-25`；独立复放 `rows=[["P","101","available"],["P","103","available"]]` |
| F-02 只用 `presence` 为真的在盘文件作样本 | 通过 | `artist-rename.js:13,119`；独立复放 `wire=[]`、`presence=[["Old/101 p0 Old.jpg",0]]`、`no_local_sample` |
| F-03 无消费字段与重复名称表示 | 通过 | `artist-existence.js:51,54`；`pixiv-user-verdict.js:21,24`；`work-artist.js:53`；`artist-rename-service.js:18-19`；`artist-rename.js:39`；`rg` 见 §5 |
| 回归：定向 gate 与全量串行 0 fail | 通过 | 定向 206/206；全量 2442 tests / 2441 pass / 0 fail / 1 skip；四校验器 PASS；`CODE_COUNT=0` |

## 3. F-01 缺失结论绑定同一来源身份

**代码落点**

- `src/server/wiring/artist-rename.js:54-60`：`boundPixivUid` 只在本画师 `listAccounts(artistId)` 中存在同 UID 的 P 账号时返回该 UID；外来 UID 返回 `null`。
- `src/server/wiring/artist-rename.js:63-66`：`isBoundName` 只认本画师当前已绑定的同名 Y/D 来源。
- `src/server/wiring/artist-rename.js:129-131`：`absent` 分支先求本轮判定身份；`own` 为真才 `markUnavailable({ artistId, platform, uid })`，否则只记 `artist_absent` 跳过改名、零写入。
- `src/server/platform/works/artist-unavailable.js:11-18`：选行在「主作者 pid」之外增加 `EXISTS (SELECT 1 FROM work_version v WHERE v.work_id = ws.work_id AND v.source = ws.source AND v.source_work_id = ?)`；`:20-25` 的 `uid` 为 `null` 时该条件短路（Y/D 真实无 UID 情形）。

**用例**（`tests/unit/b12/946-r18-absence-identity.test.mjs`，5 条）

- `946 r18 F-01 外来 UID 的缺失结论不写本画师行（FOREIGN_ABSENCE）`
- `946 r18 F-01 本画师自己账号确认缺失时置位同 UID 的行`
- `946 r18 F-01 同一画师名下 UID 不同的作品行保持原状态`
- `946 r18 F-01 名字站点按已绑定同名来源置位`
- `946 r18 F-01 名字站点外来名字不置位本画师行`

**独立复放（r6 附录 A 原脚本，当前候选）**

```text
FOREIGN_ABSENCE {"wire":[["/ajax/illust/101",7911],["/ajax/user/88?full=1",7911],
["/ajax/user/88?full=1",7912],["/ajax/user/99?full=1",7911]],
"summary":{"renamed":0,"skipped":[{"artistId":1,"from":"Old","reason":"artist_absent"}]},
"presence":[["Old/101 p0 Old.jpg",1]],"current":"Old","gallery":["Old"],
"rows":[["P","101","available"],["P","103","available"]],"bytes":"Old/101 p0 Old.jpg"}
```

目录唯一图片 101 属 UID 88、本画师绑定 77；判 88 缺失后 101 与 103 均 `available`，当前名与目录不变。请求中没有 UID 77；缺失结论没有落到 103。另以带断言的最小探针复放同一场景，`R18_AUDIT_ASSERTIONS: PASS`。

**结论**：F-01 闭合。外来 UID 走 `own=false` 零写入；本画师同 UID 的正例、同画师多 UID 的隔离例、Y 同名正例与外来名负例均有可运行证据。

## 4. F-02 只在盘文件可作为改名样本

**代码落点**

- `src/server/wiring/artist-rename.js:13`：`if (!file.present) continue;`——`local_file.present` 是 0/1 列（`005_library_columns.sql:12` 默认 1），已移走的历史行不进入样本。
- `src/server/wiring/artist-rename.js:119`：全部缺失时提前返回 `no_local_sample`，零反查、零改名。
- `src/server/library/presence.js:20-35` 仍是 `present` 的唯一写入口；`src/server/library/repository.js:98-105` 的 `listFiles` 返回 `present` 列，作业只消费该列。

**用例**（`tests/unit/b12/832-r18-presence-sample.test.mjs`，2 条）

- `832 r18 F-02 已移走的本地文件不作样本（STALE_LOCAL_FILE）`
- `832 r18 F-02 在盘文件仍作样本，缺失行不占样本名额`

**独立复放（r6 附录 A 原脚本，当前候选）**

```text
STALE_LOCAL_FILE {"wire":[],"summary":{"renamed":0,
"skipped":[{"artistId":1,"from":"Old","reason":"no_local_sample"}]},
"presence":[["Old/101 p0 Old.jpg",0]],"current":"Old","gallery":["Old"]}
```

扫描后移走唯一图片，等待 `library.verifyAtStartup()` 完成；作业零请求、零改名，SQLite 缺失行保留、当前名与目录不变。另以带断言的最小探针复放，`wire=[]`、`R18_AUDIT_ASSERTIONS: PASS`。

**结论**：F-02 闭合。已登记缺失（`present=0`）的历史行不再驱动反查与改名；全部缺失时零请求、零改名。

## 5. F-03 无消费字段与重复名称表示

**代码落点**

- `src/server/identity/artist-existence.js:51`：命名站点缺失结果只留 `{ verdict: 'absent', reason: 'empty_result' }`；`:54` 存在结果只留消费方读取的 `name`，不再带 `platform`。
- `src/server/platform/pixiv-user-verdict.js:21,24`：`absent`/`present` 只返回 `{ verdict, reason }`，不再展开 `uid`/`id`；判定输入仍用 `uid`。
- `src/server/identity/work-artist.js:53`：P 名称只写入严格观测一次；P 结果顶层不再有 `name`，观测不再带 `uid`。
- `src/server/identity/artist-rename-service.js:18-19`：P 的名称由 `resolved.strictObservation.name` 取用一次，Y/D 仍取 `resolved.name`。
- `src/server/wiring/artist-rename.js:39`：样本名只从 `resolved.names` 入集合一次。

**`rg` 取证（工作区实际输出）**

```text
$ rg -n "observation\??\.(uid|id|platform)|strictObservation\.(uid|id|platform)" src tests
（无命中，exit 1）
$ rg -n "verdict\??\.(uid|id|platform)" src/server
src/server/platform/accounts/login.js:165: ... uid: verdict.uid, username: verdict.username
src/server/platform/accounts/login.js:279: accountUid: verdict.uid,
$ rg -n "sample\.names\.add" src
src/server/wiring/artist-rename.js:39: if (item?.name) sample.names.add(String(item.name));
$ rg -n "pixivUserVerdict" src tests
src/server/identity/artist-existence.js:3,22
src/server/platform/adapters/pixiv.js:12,110
tests/unit/b12/946-r18-fields.test.mjs:8,42,46
```

`login.js` 的两处 `verdict.uid` 来自 `protocol.verify`，与 `pixivUserVerdict` 不是同一对象；`pixivUserVerdict` 的两个生产消费方只读 `verdict`/`reason`。

**独立复放（r6 附录 A `FIELDS`）**

```text
absentFields={"verdict":"absent","reason":"empty_result"}
presentFields={"verdict":"present","reason":"user_id_match","name":"Remembered"}
workFields={"ok":true,"names":[{"source":"P","name":"Remembered"}],"uid":"88","port":7911,
"observation":{"verdict":"present","reason":"user_id_match","name":"Remembered"}}
```

缺失结果无 `platform`/`name`；P 判定无 `uid`/`id`；观测无 `uid`/`id`/`platform`；作业只在 `artist-rename.js:39` 入集合一次。带断言的最小探针同时校验 `presentFields` 与 `workFields.observation` 的键集合分别为 `name/reason/verdict`，`R18_AUDIT_ASSERTIONS: PASS`。

**用例**（`tests/unit/b12/946-r18-fields.test.mjs`，5 条）

- `946 r18 F-03 命名站点缺失结果不带 platform／name`
- `946 r18 F-03 命名站点存在结果只带消费方读取的名字`
- `946 r18 F-03 pixiv 判定不产出无人读的 uid／id`
- `946 r18 F-03 P 反查只在观测里保存一次名字`
- `946 r18 F-03 作业只把 P 名字加入样本集合一次`

**结论**：F-03 闭合。r6 点名的缺失结果 `platform`/`name`、Pixiv 判定 `uid`/`id`、`work-artist.js` 的 P 顶层 `name`、`artist-rename-service.js` 的双路传递与 `artist-rename.js` 的双次入集合均已收敛；P 名称的权威写入只在 `work-artist.js:53` 一处。

## 6. 回归

| 命令 | 实际输出 |
|---|---|
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | exit 0，tests 206，pass 206，fail 0，skipped 0 |
| `node --test --test-concurrency=1` | exit 0，tests 2442，pass 2441，fail 0，skipped 1，duration_ms 407344.2843；日志 `D:/tmp/b12-m3-r18-first-full.log`，`not ok` 0 |
| `node --test --test-reporter=tap tests/unit/b12/946-r18-absence-identity.test.mjs tests/unit/b12/832-r18-presence-sample.test.mjs tests/unit/b12/946-r18-fields.test.mjs` | exit 0，tests 12，pass 12，fail 0，skipped 0 |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS S6 后发需求对应 — 19 条`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS T7 fill 行对齐`、`统计：已实现 153 / 待依赖 3 / 未实现 6`、`PASS BATCH-TABLE B12` |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1821` |
| 代码体积检查 | `CODE_COUNT=0` |

全量日志中 `unhandledRejection` 的唯一匹配是测试名 `741 F04 第二阶段 meta 替换失败时回滚已落盘 .bin 且后台排程无 unhandledRejection`，不是运行时错误。

## 7. 观察项（不阻断）

### W-01 `work-artist.js` 失败结果仍带无消费的 `name`/`accountUid`

`src/server/identity/work-artist.js:7` 的 `failed()` 返回 `{ ok:false, reason:'temporary', source, workId, name:'', accountUid:'' }`；`artist-rename-service.js:15` 在 `!resolved.ok` 时只取 `reason`，`name`/`accountUid` 无生产读者。该形状在 r18 之前已存在，且被 `946-work-artist-reverse.test.mjs:100-107` 作为失败契约断言；不属于 r6 F-03 点名的存在性响应/Pixiv 判定字段。建议后续按“失败结果只留 reason”统一收敛，本轮不阻断。

### W-02 启动时 `verifyAtStartup()` 未 await，无授权分支可能先跑改名作业

`src/server/main.js:388` 调 `library.verifyAtStartup()`（`presence.verifyPresence()` 内部 `setImmediate`），`:413-414` 的无授权分支用 `Promise.resolve().then(() => artistRenameJob.run())`（微任务）先于该 `setImmediate` 执行。r6 的 `STALE_LOCAL_FILE` 反例是先完成核查再运行同一作业，故本项不是 F-02 的阻断点；已登记 `present=0` 的行也已被 `artist-rename.js:13` 过滤。残留的是“扫描后、核查前被删除的文件仍带 `present=1`”的瞬时窗口。若把“在盘文件”严格读成“核查完成后才可取样”，应在启动链上先 await 核查再调度改名；本轮按反例口径判 F-02 闭合，记为观察项。

### W-03 `workFields` 中 P 名称仍有“观测权威 + `names` 投影”两处序列化

`artist-rename-service.js:18-19` 从 `resolved.strictObservation.name` 派生 `names[0].name`，`:27` 又原样返回 `observation`；因此 `FIELDS` 输出里 `names[0].name` 与 `observation.name` 同值。权威写入只有 `work-artist.js:53` 一处，作业只在 `artist-rename.js:39` 入集合一次，故本轮按“唯一权威写入 + 单次消费”判 F-03 闭合；若二审采用“结果对象内同值只可出现一次”的更严口径，需要再收敛 `names` 投影。此项不影响当前功能与回归。

## 8. 结论

F-01、F-02、F-03 均有代码落点、可运行用例与独立复放证据；定向 gate 206/206、全量串行 2442/2441/0/1、四校验器 PASS、`CODE_COUNT=0`。三条观察项均非本轮阻断。

M3_R18_FIRST_END: closed=3/3 fail=0 warn=3
