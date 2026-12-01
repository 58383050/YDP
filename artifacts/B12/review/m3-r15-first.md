# 一审（增量）：B12 M3 r15

**结论：F-01…F-08 全部闭合，closed=8/8，fail=0，warn=5。** 候选以未提交工作区为准
（HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`；`src`／`tests`／`tools`
共 1352 个文件，与 r15 报告一致）。八条阻断逐条按代码、用例与二审附录 A／B 原脚本复放核对；
18 例红态 `12 fail / 6 pass` 的复原清单与 11 个文件 13 处变异逐处比对可信；定向 185/185、
全量串行 2421/2420/0/1 本轮各复现一次；四校验器 PASS、`CODE_COUNT=0`。五项警告均为报告口径
或潜在重复表示，不阻断。

## 范围与取证方式

- 只核 `artifacts/B12/review/m3-second-r4.md` 的 F-01…F-08；交付件 `artifacts/B12/m3-r15.md`。
- 代码锚点逐行核对当前文件；二审附录 A／B 从报告中原样抽取，在仓库根目录直接运行，未改夹具。
- 受保护文件 `artifacts/B12/fill.json`（06:02:15）、`rule-table.md`（06:02:18）、
  `debt.md`（11-30 17:49）、`rulings.md`（12-01 00:31）复核前后 mtime 未变；本报告之外未写任何文件。

## 必核结论

| 必核项 | 结论 | 关键证据 |
|---|---|---|
| 1 F-01 观测键／共用表／复放 | 通过 | 键含来源、查找键、实际出口；生产链只注入一张 Map；`CACHED_OBSERVATION_WRONG_PORT` 与 `DUPLICATE_CONTROL` 复放符合期望 |
| 2 F-02 对照候选逐个过滤 | 通过 | 同 UID／缺名候选 `continue`；`SAME_UID_THEN_INDEPENDENT` 用 99 完成确认，`SAME_UID_CONTROL_ONLY` 零对照停在不确定 |
| 3 F-03 Y 分类查询／多名 | 通过 | 不再读普通详情前缀；分类表两个以上 `artist` 判不确定并保留原名 |
| 4 F-04 正确端点核对 | 通过 | `off_domain` 首判、正文丢弃、判不确定；`P_REDIRECT` 复放 `renamed=0` |
| 5 F-05 确认缺失状态联动 | 通过 | 经既有 `confirmSourceDeletion` 置 `unavailable_confirmed`；不删本地字节；`OUTSIDE_LIST_AND_SIX` 复放正确 |
| 6 F-06 包根深层保持原名 | 通过 | 只有顶层 `.mpkg/.bin` 改名；`MIX` 深层为 `YNow/nested/101 p0 Old.bin` |
| 7 F-07 一层目录只删一次 | 通过 | `MIX`、`ROOT_LOCKED` 均 `oneRemovals=[true]` |
| 8 F-08 死面清理 | 通过 | `exists` 覆盖、`passThroughExists` 二次选择、`verdicts.length===0` 兜底均无残留；注入 `exists` 不再放行 |
| 9 红态复原清单 | 通过 | 11 文件 13 处变异与 diff 一致；红态 tap 为 `18 tests / 6 pass / 12 fail`；7 个 r15 用例文件与红态副本逐文件哈希相同 |
| 10 回归 | 通过 | 定向 185/185；全量串行 2421/2420/0/1；四校验器 PASS、`CODE_COUNT=0` |

## F-01 按（来源, 查找键, 出口）去重，反查与探针共用一表

- `src/server/identity/artist-observation.js:3` 是唯一键函数；P 用 UID、Y/D 用名字、出口为空归
  `direct`。
- `src/server/identity/work-artist.js:40-41,68` 用同一键读写观测，键含
  `options.egress?.port`；`src/server/wiring/artist-existence-control.js:29` 用
  `observationKey(artist.platform, artist, slot.port)`，两边键形一致。
- `src/server/identity/artist-rename-service.js:11` 改为注入 `observations`；
  `src/server/wiring/startup-artist-rename.js:41,46,70` 只建一张 Map，同时交给存在性接线与
  `startArtistRenameAtStartup`；`src/server/wiring/artist-rename-startup.js:18,20` 再交给
  `createArtistRenameLookup`。生产链没有第二张观测表。
- 二审附录 A 原脚本复放：`CACHED_OBSERVATION_WRONG_PORT` wire 为 4 条
  `88@7911`（缺失）→ `88@7912`（存在）→ `illust/102@7912`，没有第二次 `88@7912`；
  `renamed=1`，第二画师 `target_folder_exists`，根目录 `["Alternate","Second"]`。
  `DUPLICATE_CONTROL` 只出现一次 `Y /artist.json?name=YNow @7911`、一次
  `Y /artist.json?name=ControlY @7911`，随后才是第二画师的 `id:202` 分类查询。
- 用例 `tests/unit/b12/946-r15-observation-cache.test.mjs` 4/4 通过；第 4 例用真实共享 Map
  证明反查命中探针观测后不再发请求。

## F-02 对照候选逐个过滤，后续独立候选可达

- `src/server/wiring/startup-artist-rename.js:18-34` 的 `controlArtist` 按库顺序遍历，排除目标
  `artistId`，缺名候选 `continue`，再用 `usableControl` 过滤同 UID；`:47` 的 `findControl`
  回调带 `excludeArtistId`。
- 可用性谓词只有 `src/server/identity/artist-existence.js:61-66` 一处；确认入口 `:76` 复用
  同一谓词，没有第二套同 UID 判定。
- 复放：`SAME_UID_THEN_INDEPENDENT` 发 `88@7911`、`88@7912…7915`、`99@7911`，结果
  `artist_absent`；`SAME_UID_CONTROL_ONLY` 只发 `88@7911`，零对照请求，`artist_uncertain`，
  原名保留。
- 用例 `tests/unit/b12/946-r15-control-candidates.test.mjs` 2/2 通过。

## F-03 Y 一律走分类查询，多名即不确定

- `src/server/identity/work-artist.js:82-87` 的 Y 分支只调 `fetchPostTags`；适配器
  `src/server/platform/adapters/yandere.js:68-77` 固定 `api_version=2&include_tags=1`，不再先读
  普通详情。
- `src/server/identity/work-artist.js:12-15` 取全部 `artist` 条目；`:85` 两个及以上返回
  `{ ok:false, reason:'artist_uncertain' }`，不取首条。
- 复放：`Y_CLASSIFICATION_FAIL` 只发分类查询，`renamed=0`、`reason=temporary`；
  `Y_TWO_TAGS` 为 `renamed=0`、`reason=artist_uncertain`、根目录保留 `Old`；`MIX` 单条
  `YNow` 正常改名。
- 用例 `tests/unit/b12/946-r15-y-classification.test.mjs` 3/3 通过。

## F-04 只接受正确端点的响应

- `src/server/platform/failure.js:45` 在 `outcomeFromResponse` 首判
  `redirectedOffDomain → 'off_domain'`；`:28,35` 将 `off_domain` 归临时失败，不进入 permanent。
- `src/server/platform/adapters/pixiv.js:39-43` 遇 `off_domain` 丢弃正文，只留故障类别；
  `src/server/identity/artist-existence.js:112-114` 探针同样直接返回
  `{ ok:false, errorKind:'off_domain', body:'' }`。
- 复放：`P_REDIRECT` 的站外 `200`、UID 88、名称 `Redirected` 不再被采信，结果
  `renamed=0`、`skipped=[{reason:"artist_uncertain"}]`、根目录 `["Old"]`。
- 用例 `tests/unit/b12/946-r15-response-origin.test.mjs` 3/3 通过，含同源正常响应仍判存在的反例。

## F-05 确认缺失后的状态联动

- `src/server/platform/works/artist-unavailable.js:8-27` 只从该画师文件解析来源身份，按
  `source/source_pid` 找已绑定行，逐行调用既有唯一入口
  `availability.confirmSourceDeletion`（`:22`），不删字节、不删记录；`:19-24` 的
  `withTransaction` 与 `confirmSourceDeletion` 内的 `withTransaction` 由 `db.js:64-81` 的
  savepoint 嵌套支持。
- `src/server/platform/failure.js:21-22,35` 登记 `artist_confirmed_absent` 为 permanent 输入；
  `src/server/wiring/artist-rename.js:107` 在判 `absent` 后先置状态再返回 `artist_absent`；
  `src/server/wiring/startup-artist-rename.js:55-60,69` 注入 `markUnavailable` 与
  `identify: parseFileIdentity`，platform 域不反向依赖 library。
- 复放：`OUTSIDE_LIST_AND_SIX` 输出 `skipped=[{reason:"artist_absent"}]`、
  `workStatus="unavailable_confirmed"`、`roots=["Old"]`；本地 `Old/101 p0 Old.jpg` 仍在。
- 用例 `tests/unit/b12/946-r15-artist-unavailable.test.mjs` 2/2 通过；第二例为反例，
  `uncertain` 时状态仍 `available`。

## F-06 包根深层保持原名

- `src/server/library/package-link.js:46-48` 以 `const topLevel = file === name;` 限定只有顶层
  `.mpkg/.bin` 执行 `replaceArtistName`；深层内容搬入新根但内部名不变。
- 复放 `MIX` 的 `packages` 为
  `YNow/101 p0 YNow.bin`、`YNow/101 p0 YNow.mpkg`、`YNow/nested/101 p0 Old.bin`；同次图库深层
  `YNow/one/inner/777 p0 Old.jpg` 保持原名。
- 用例 `tests/unit/b12/832-r15-package-deep-and-single-removal.test.mjs` 第 1 例通过。

## F-07 一层目录只规划一次、只删一次

- `src/server/library/renamer.js:60-67` 先建 `groupDirs`，`collectResidual` 遇到已由 `groups`
  规划的一层目录不再登记到 `residualDirs`；删除仍各走一次 `rmdir-source`，`noop` 不再掩盖重复。
- 复放：`MIX` 与 `ROOT_LOCKED` 均 `oneRemovals=[true]`；`ROOT_LOCKED` 仍
  `reverseMoves=5`、根目录恢复 `["Old","PNow"]`、原因为 `audit-old-root-locked`。
- 用例 `tests/unit/b12/832-r15-package-deep-and-single-removal.test.mjs` 第 2 例通过。

## F-08 去死面与不可达分支

- `src/server/wiring/artist-rename-startup.js` 已无 `exists` 覆盖参数与
  `passThroughExists ? … : …` 二次选择；`:71` 只把唯一生产闸 `existenceCheck` 交给作业。
- `src/server/wiring/artist-rename.js:78-84` 已删 `verdicts.length === 0` 兜底；
  `collectSamples` 保证每个成功样本入 Map，逐样本循环只有提前返回或入 verdict 两条路径。
- `rg -n 'passThroughExists|verdicts\.length' src/server/wiring` 无命中；用例
  `tests/unit/b12/946-r15-dead-surface.test.mjs` 2/2 通过，其中第 1 例注入 `exists` 后仍
  `renamed=0`、`artist_uncertain`，证明覆盖参数确已失效。

## 红态复原清单

- `D:\tmp\b12-r15-red\RED_MUTANTS.txt` 列 13 行、11 个唯一文件；逐文件 diff 共 13 处，
  与 F-01…F-08 的修复点一一对应（含 `artist-rename-startup.js` 2 处、`artist-rename.js` 2 处）。
- 7 个 r15 用例文件在红态副本与当前工作区的 SHA-256 全部相同，红态不是靠削弱用例得到的。
- 红态 tap 实为 `1..18 / tests 18 / pass 6 / fail 12`；失败项映射：
  F-06→1、F-07→2、F-05→3、F-02→5、F-08→7/8、F-01→11/12、F-04→13/14、F-03→16/17。
- 6 条红态即通过：4（不确定不改状态）、6（仅同 UID 零对照）、9/10（反查同口去重与跨口不合并）、
  15（同源正常响应）、18（分类表无 artist）。均为真实安全边界或该轮未坏的半边，不是空断言。

## 回归与 gate

| 命令 | 实际输出 |
|---|---|
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | `tests 185 / pass 185 / fail 0 / skipped 0`，exit 0 |
| `node --test --test-concurrency=1` | `tests 2421 / pass 2420 / fail 0 / skipped 1`，exit 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1820` |
| 单文件体积（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` > 20000 B） | `CODE_COUNT=0` |
| 二审附录 B 实际 `main.js` 回放 | `MAIN_NORMAL {"timeline":["observed","qualified",["/ajax/illust/101",7911],["/ajax/user/88",7911],"refresh"],"roots":["New"]}`；`MAIN_THROW {"timeline":["observed","qualified","rename_run_sql_fault",["artist rename startup failed","audit-folder-read-fault"],"refresh"],"roots":["Old"]}` |

## 警告（不阻断）

- **W-01 红态口径不完整**：r15 报告称 6 条红态即 PASS 的是「同 UID 零对照、同源正常响应、
  分类表无 artist、不确定不改状态」四类，实际 6 条还包含 F-01 的 9／10 两条反查去重用例。
  红态 tap 本身正确，属报告描述遗漏。
- **W-02 观测表的默认参数仍是潜在第二入口**：`artist-rename-service.js:11` 与
  `artist-rename-startup.js:18` 保留 `observations = new Map()` 默认值；生产链两条入口都显式
  注入同一张表，运行时只有一张，但未来调用方省略参数即可静默分叉。建议改为必传，或把
  「一张表」写进装配契约。另 `startup-artist-rename.js:68-69` 在 `...existence` 之后又显式写
  `findControl: existence.findControl`，同一事实重复一次，可删。
- **W-03 `artistTagOf` 已是恒等变换**：`artist-rename-service.js:7-9` 仍在剥 `artist:` 前缀，
  但 F-03 后反查的 P／Y／D 名称都不再带该前缀（Y 适配器 `yandere.js:51` 也已先剥）。这是
  存量残留的不可达分支，不是本轮新增，按最高要求 4 可在后续清理。
- **W-04 判定单元测试未扩枚举**：`tests/unit/platform/failure.test.js` 的临时族与永久族枚举
  未加入 `off_domain`／`artist_confirmed_absent`；本轮由 F-04／F-05 端到端用例覆盖，单元层
  留一个口径缺口。
- **W-05 r15 报告模块数口径矛盾**：§9.5 写「新增模块仅 `artist-observation.js`」，但 §5 同时
  新增 `src/server/platform/works/artist-unavailable.js`，归属快照 `modules=445` 也比二审 r4
  的 443 多 2。属报告表述问题，代码与快照本身一致。

## 五条判据核对

1. **功能完整**：F-01…F-08 均有 `文件:行`、用例名与附录 A／B 复放输出；18 例红→绿可复现，
   定向与全量回归均 0 fail。未发现新的未交付 seq。
2. **模块化**：`artist-observation.js` 只承载去重键，`artist-unavailable.js` 只承载确认缺失的
   行选择；依赖方向 identity ← wiring、platform 不反向依赖 library；无新增 `extends`；观测表
   为每轮注入的实例状态，未新增模块级可变状态；`CODE_COUNT=0`。
3. **禁止补丁套补丁**：F-01 合并两张观测表而不是再加旁路；F-05 只经既有
   `confirmSourceDeletion`；F-06／F-07 修在原规划函数内，未加后置修补。
4. **禁止给不存在的东西加判定**：`exists` 覆盖、二次选择、空兜底已删除；`observationKey`
   只有两个生产调用方；`artist_confirmed_absent` 是真实输入并经 `classifyOutcome` 登记。
   W-02 的默认参数与 W-03 的恒等分支是存量/潜在面，不构成新的无调用公开面。
5. **良好的修改空间**：出口键与观测表各只有一份生产表示；新增来源只需扩 `observationKey`
   一处；删除死面后 `artist-rename-startup` 只保留单一生产闸。W-02 的重复 `findControl` 建议
   顺手收敛。

M3_R15_FIRST_END: closed=8/8 fail=0 warn=5
