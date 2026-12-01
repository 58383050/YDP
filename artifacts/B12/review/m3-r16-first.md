# 一审（增量）：B12 M3 r16

**结论：W-02／W-03／W-04 全部闭合，closed=3/3，fail=0，warn=1。** 候选以未提交工作区为准
（HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`）。三条警告逐条按当前代码、
用例与实跑核对；越界写已按内容哈希核实为「写入后恢复、字节与 HEAD 相同」；定向 189/189、
全量串行 2425/2424/0/1 本轮各复现一次，四校验器 PASS、`CODE_COUNT=0`、归属快照
`modules=445 seq=252/2 missing=0 state=20`。唯一警告是 `resolveWorkArtist` 仍容忍缺表
（`observations?.`），属存量可选面，不阻断。

## 范围与取证方式

- 只核 `artifacts/B12/review/m3-r15-first.md` 的 W-02／W-03／W-04；交付件 `artifacts/B12/m3-r16.md`。
- 代码锚点逐行核对当前文件；`git --no-pager diff --no-index` 用 r15 红态副本
  `D:\tmp\b12-r15-red\tests` 比对 7 个被改用例，确认改动只有「补必传 `observations: new Map()`」
  与「删重复的 `findControl` 实参」，无断言增删。
- 受保护文件 `artifacts/B12/fill.json`（06:02:15）、`rule-table.md`（06:02:18）、
  `debt.md`（11-30 17:49）、`rulings.md`（12-01 00:31）复核前后 mtime 未变；本报告之外未写任何文件。

## 必核结论

| 必核项 | 结论 | 关键证据 |
|---|---|---|
| 1 W-02 缺表即失败、无默认 `new Map()` | 通过 | 三处装配共用 `requireObservationTable`；`src` 内观测表只在 `startup-artist-rename.js:41` 创建一次；4 例定向 4/4 |
| 2 W-02 `findControl` 重复已收敛 | 通过 | `startup-artist-rename.js` 只有 `:47` 一处实参，`:68` 的 `findControl: existence.findControl` 已删，`...existence` 传同一函数 |
| 3 W-03 `artistTagOf` 移除且无真实带前缀输入 | 通过 | `rg --fixed-strings artistTagOf src` 零命中；P/Y/D 三条来源逐条核对无前缀生产者 |
| 4 W-04 判定单测枚举补齐 | 通过 | `failure.test.js:24` 含 `off_domain`、`:28` 逐个断言两个 permanent 输入；与 `failure.js:28,35` 一致，6/6 通过 |
| 5 越界写：快照恢复且无其他越界 | 通过 | 工作区 blob `b94e27ac…` ＝ HEAD blob；候选指纹 `ae4dee05…` 与 r16 报告一致；窗口内写入仅报告列出的 14 个文件 |
| 6 回归 | 通过 | 定向 189/189；全量串行 2425/2424/0/1；四校验器 PASS、`CODE_COUNT=0` |

## W-02 观测表只有一张，且必须显式注入

- 唯一校验入口：`src/server/identity/artist-observation.js:9-11` 的 `requireObservationTable`
  非 `Map` 即抛 `TypeError('artist_observation_table_required')`；`rg` 全仓只有 3 个消费方，无第二个实现。
- 三处装配均删默认值并校验：
  `src/server/identity/artist-rename-service.js:8-9`（构造即抛）、
  `src/server/wiring/artist-rename-startup.js:18,21`（`createArtistRenameLookup` 在函数首句抛）、
  `src/server/wiring/artist-existence-control.js:5,7`（`:31,34` 只读写校验后的 `table`）。
- 生产链唯一建表：`src/server/wiring/startup-artist-rename.js:41` 建一张 Map，`:46` 交存在性接线、
  `:69` 交启动作业；`src/server/main.js:392` 是唯一生产调用方。`rg --fixed-strings "observations = new Map"`
  在 `src` 只剩这一行（另一命中在 r15 用例内自建表，属测试）。
- 缺表行为确定：`tests/unit/b12/946-r16-observation-table.test.mjs` 三例分别断言
  反查装配、存在性接线、启动装配缺表即抛；单文件实跑 `1..4 / tests 4 / pass 4 / fail 0`。
  因校验在装配首句，`startArtistRenameAtStartup` 不会先取端口再失败，也不存在「静默新建第二张表」分支。
- `findControl` 重复已收敛：`startup-artist-rename.js` 中该名只在 `:47` 作为
  `createArtistExistenceWiring` 实参出现一次，`:61-69` 用 `...existence` 把 `findControl` 传给作业；
  `artist-rename-startup.js:16,26` 只消费参数，不再有第二份赋值。
- 用例侧改动经与红态副本逐文件比对，7 个文件全部是插入式改动（补 `observations: new Map()`；
  r11／r13 两处删 `findControl,` 实参），断言未放宽。

## W-03 删除恒等变换 `artistTagOf`

- `src/server/identity/artist-rename-service.js:17-18` 直接使用 `resolved.name`；
  `rg --fixed-strings artistTagOf src tests` 只命中新用例的静态断言（`946-r16-observation-table.test.mjs:40`），
  源码零命中；`startsWith('artist:')` 在 `artist-rename-service.js` 亦零命中。
- 逐来源确认无带前缀的真实输入：
  P 取 `checked.user.name`（`work-artist.js:54`；缓存命中同源 `:48-49`），适配器 `pixiv.js` 的 `artistName`
  不作改名依据；Y 只取 `fetchPostTags` 分类表键（`work-artist.js:12-14,82-87`），
  `yandere.js:68-77` 返回 `body.tags` 原键，键即标签名，`artist:` 前缀只在列表路径 `yandere.js:51` 剥离；
  D 取 `work.artistTag`（`work-artist.js:79`），`danbooru.js:37,58` 只做切分／trim，
  `tag_string_artist` 本身不带前缀。
- `rg --fixed-strings "artist:" src/server/identity src/server/wiring src/server/platform/adapters` 剩余命中
  只有 `yandere.js:51`（列表路径剥离）与 `identity/binding.js` 的事件键（`artist:<id>`，非画师名），
  确认无第二处名字前缀生产者；删除后反查名称路径不存在被截断的输入。

## W-04 判定单测枚举补齐

- `tests/unit/platform/failure.test.js:24` 临时族枚举含 `off_domain`，与
  `src/server/platform/failure.js:28` 登记一致，并同时断言 `isConfirmedDeletion` 为 `false`。
- `failure.test.js:28-31` 永久族改为逐个断言 `source_confirmed_deleted`、`artist_confirmed_absent`，
  两者均要求 `isConfirmedDeletion === true`，与 `failure.js:35` 的两个 permanent 输入一一对应；
  未知观测仍 `assert.throws`，未放宽。
- 实跑 `node --test tests/unit/platform/failure.test.js`：`tests 6 / pass 6 / fail 0`。

## 越界写核对

- `git status --porcelain -- artifacts/B05/m5/build/contract-snapshot.json` 无输出；
  `git rev-parse HEAD:…` 与 `git hash-object` 均为 `b94e27ace7cf2cc32676e248fcaec3a76eef6dec`，
  内容与 HEAD 逐字节一致。该文件 mtime 为 07:20:58，晚于 r15 报告、早于首个源码改动（07:21:16），
  与报告「首跑漏写 `--out` 覆盖后立即 `git checkout-index -f` 恢复」的时间线吻合——留下写痕迹但内容无差异。
- 候选指纹独立复算：`src`＋`tests`＋`tools` 共 1353 个文件，按相对路径（正斜杠）`localeCompare` 排序，
  每行 `<sha256>  <path>` 以 LF 连接后再 SHA-256 ＝
  `ae4dee05532fa36b5367531ccc6a1eed68b25a2ab0afe423c4435cc06a2b32c4`，与 r16 报告 §0 一致，
  说明报告出具后 `src`／`tests`／`tools` 无任何改动。
- 07:10 之后全仓写入只有：`artifacts/dispatch/B12-m3-r16.md`、上述快照（已恢复）、报告列出的
  5 个源文件＋9 个用例文件、`artifacts/B12/m3-r16.md`、`artifacts/review-dispatch/B12-m3-r16-first.md`
  与本报告；`artifacts/B05` 下唯一 `??` 是 11-19 的 `m5/r10-apply.mjs`，早于本轮。
  无其他越界写。

## 回归与 gate

| 命令 | 实际输出 |
|---|---|
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | `1..189 / tests 189 / pass 189 / fail 0 / skipped 0`，exit 0 |
| 同上再加 `tests/unit/platform/failure.test.js`（r16 报告 §5.1 口径） | 189＋6＝195，与报告 `195/195` 一致（本轮按派单命令只跑前者） |
| `node --test --test-concurrency=1` | `tests 2425 / pass 2424 / fail 0 / skipped 1`，exit 0（368.5 s） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`（153 已实现／3 待依赖／6 未实现） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1820` |
| 单文件体积（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` > 20000 B） | `CODE_COUNT=0` |
| `node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-r16-first-contract.json` | `SNAPSHOT modules=445 seq=252/2 missing=0 state=20` |

本轮首跑即全绿，未复现 r16 报告所述 `1051-download-waiting-provider` 的 `listen(0)` 竞态；
该现象与本轮三处改动无调用关系，不另计。

## 警告（不阻断）

- **W-01 `resolveWorkArtist` 仍容忍缺表**：`src/server/identity/work-artist.js:41,68` 用
  `observations?.get` / `observations?.set`，缺表时静默跳过缓存（P 分支会重复请求）。
  生产入口已由 `artist-rename-service.js:9` 强制，故不构成第二张表或错误结论；
  但该分支在测试中真实可达（`946-work-artist-reverse.test.mjs:8` 的 P 用例不传表），
  属存量可选面。建议后续把表在 `resolveWorkArtist` 边界一并设为必传，与 W-02 收口口径统一；
  本轮不阻断，因 r16 范围只及三处装配默认值，且不存在静默分叉。

## 五条判据核对

1. **功能完整**：W-02／W-03／W-04 各有 `文件:行` 与实跑证据；定向 189/189、全量 2425/2424/0/1；
   `export-contract --seqs 946,832 missing=0`；未新增欠账，未改账目文件。
2. **模块化**：观测表契约只由 `artist-observation.js:9` 一处表达，三个消费者共用；
   依赖方向仍 identity ← wiring，`main.js:392` 单点装配；无新增 `extends`；观测表仍是装配期注入的
   每轮实例（`state=20` 未变），未新增模块级可变状态；`CODE_COUNT=0`。
3. **禁止补丁套补丁**：删除默认值而不是「缺表就建表」的旁路；`findControl` 删重复项；
   `artistTagOf` 直接删除、未留兼容层。
4. **禁止给不存在的东西加判定**：`requireObservationTable` 校验的是原默认值真实可省略的失败面；
   `artistTagOf` 在确认三条来源均无前缀后删除；未新增无调用公开面（`requireObservationTable` 3 个消费方）。
   残留的 `observations?.` 已记 W-01，属存量，不构成本轮新增判定。
5. **良好的修改空间**：「一张表」只在一处校验、一处创建；新增观测消费者只需复用同一入口；
   删掉前缀变换后反查名称路径只剩一条直线。

M3_R16_FIRST_END: closed=3/3 fail=0 warn=1
