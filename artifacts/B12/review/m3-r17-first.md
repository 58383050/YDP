# 一审（增量）：B12 M3 r17

**结论：F-01…F-05 全部闭合，closed=5/5，fail=0，warn=2。** 候选以未提交工作区为准
（HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`；`src`／`tests`／`tools`
共 **1354** 个文件，按相对路径排序后逐文件 SHA-256 再整体 SHA-256
＝ `01d11d6a73ed91bf0d11f3bba5b169d242b59d327985442bdb81b9f83910c4ef`，与 r17 报告一致）。
五条阻断逐条按代码、用例与二审附录 A／B 原脚本复放核对；红态 5/5 fail 的日志实存且失败点吻合；
定向 194/194（加 `failure.test.js` 为 200/200）、全量串行 2430/2429/0/1 本轮各复现一次；
四校验器 PASS、`CODE_COUNT=0`。两条警告均为报告口径／存量记账，不阻断。

## 范围与取证方式

- 只核 `artifacts/B12/review/m3-second-r5.md` 的 F-01…F-05；交付件 `artifacts/B12/m3-r17.md`。
- 代码锚点逐行核对当前工作区；二审附录 A 按其自带提取命令运行，仅在内存中补
  `attributionRepo` 一项（r17 报告 §6.6 已声明同一改法）；附录 B 原样运行。
- 受保护文件复核前后 mtime 未变：`fill.json`（12-01 06:02:15）、`rule-table.md`（06:02:18）、
  `debt.md`（11-30 17:49:36）、`rulings.md`（12-01 00:31:32）；`review/` 最新仍为
  `m3-second-r5.md`（08:02:07）。本报告之外未写任何文件。

## 必核结论

| 必核项 | 结论 | 关键证据 |
|---|---|---|
| 1 F-01 端点核验唯一字段 | 通过 | `http-get.js:67,98,110` 三路返回 `wrongEndpoint`；`:231-233` 唯一 `sameEndpoint`；`failure.js:45` 唯一映射；消费侧只读该字段。同站换路径 P／Y／D 均 `uncertain`，正常端点 12/12 实测通过 |
| 2 F-02 按归属选行 | 通过 | `artist-unavailable.js:9-20` 唯一 SQL 按主作者 pid 经 `work_id` 关联；`startup-artist-rename.js:54-59` 注入归属读面；`SKIP_CONTROL_AND_ISOLATE` 复放只置 101／103，102 保持 `available` |
| 3 F-03 D 多名拆分 | 通过 | `work-artist.js:71-86` 空白拆分；两个及以上 → `artist_uncertain`、零个 → 临时失败、单名照常精确匹配；`D_MULTI_TAG` 复放零 `/artists.json` 请求、D/301 仍 `available` |
| 4 F-04 选名只认本轮过闸名 | 通过 | `artist-rename.js:78-90` 快照只放本轮 present 来源名＋`ywiki`；`UNSAMPLED_Y` 复放改名为 `PixivLive`，库存 `y=StoredY` 未参与 |
| 5 F-05 死面清理 | 通过 | `artist-existence.js` 无 `ports=null`／`Array.isArray(ports)`／`initial.verdict === 'present'`／空名校验／`exact.id`；未换新死面，直调处均补 `ports` |
| 6 回归 | 通过 | 定向 194/194（含 `failure.test.js` 200/200）、全量 2430/2429/0/1，本轮各复现一次 |

## F-01 同站换端点不得采信

- **一处判定**：`src/server/platform/http-get.js:231-233` 的 `sameEndpoint` 比较 origin＋pathname，
  查询串不参与；fetch 未发出时 `wrongEndpoint=false`（`:67`），正文读取失败（`:98`）与成功（`:110`）
  两路都按最终 `res.url` 计算。`src/server/platform/failure.js:45` 把 `res.wrongEndpoint` 唯一映射为
  `wrong_endpoint`，`:28` 将其登记进临时故障族（不置失效）。
- **消费侧只认该字段**：`src/server/platform/adapters/pixiv.js:39-43` 在解析正文前丢弃非请求端点响应
  （含 404 专属缺失正文）；`src/server/identity/artist-existence.js:101-102` 把整条响应按传输故障处理、
  不交正文。`redirectedOffDomain` 只剩 `src/server/account-health/probe-verdict.js:14` 的跨域迁移事实，
  身份链无第二读点（`rg` 全仓核对）。
- **用例**：`tests/unit/b12/946-r17-closures.test.mjs:31` 真实回环 HTTP——`/ajax/user/88?full=1`
  302 到同路径去查询串 → `ok=true,name=QueryOnly`；`/ajax/user/77` 302 到 `/ajax/unrelated-endpoint`、
  `/ajax/user/55` 302 到另一 origin → 均 `wrong_endpoint`，探针 `uncertain`。
  `tests/unit/b12/946-r15-response-origin.test.mjs:57,59` 同步断言 `wrong_endpoint`。
- **独立实测（本轮新增，不落文件）**：真实回环下 P／Y／D 三站作品与存在性正常端点 6/6 通过；
  Y／D 作品与 P／Y／D 存在性同站换路径 6/6 落 `wrong_endpoint`／`uncertain`，合计 12/12 PASS。
- **附录 A 复放**：`SAME_ORIGIN_WRONG_ENDPOINT` → `renamed=0,reason=artist_uncertain,current=Old`；
  `OFF_ORIGIN` 同；`SAME_ORIGIN_WRONG_ENDPOINT_HTTP` 实际 `finalUrl=…/ajax/unrelated-endpoint,
  offOrigin=false,status=200`。

## F-02 画师确认失效按归属选行

- `src/server/platform/works/artist-unavailable.js:9-20`：入参改为归属读面 `listWorks(artistId)`；
  唯一 SQL `:10-14` 按 P 行 `source_pid` 取 `work_id`，再选目标来源行，与本地目录成员无关；
  写入口仍只经 `availability.confirmSourceDeletion`（`:22-25`，嵌套事务由 `db.js:64-79` 的 savepoint 支持）。
- `src/server/wiring/startup-artist-rename.js:54-59` 由组合根注入 `attributionRepo`，
  `listWorks` 取 `listAttributionsByMainArtist(artistId).map(row => row.pid)`；
  `src/server/main.js:392-399` 传入既有 `attributionRepo`（`main.js:91`，review／ai 同一实例），
  wiring 不 import 归属域。`tests/unit/attribution/dependency-direction.test.js` 本轮实跑 6/6 PASS。
- **用例**：`946-r17-closures.test.mjs:136`——101／103 归本画师（103 无本地文件）、102 归他画师但
  文件在本画师目录；期望 `[P/101 unavailable_confirmed, P/102 available, P/103 unavailable_confirmed,
  Y/201 available]`，本地字节与当前名保留。
- **附录 A 复放**：`SKIP_CONTROL_AND_ISOLATE` 实产
  `owners=[[101,1],[102,4],[103,1]]`、
  `rows=[["P","101","unavailable_confirmed"],["P","102","available"],["P","103","unavailable_confirmed"],
  ["Y","101","available"]]`、`localBytes="Old/101 p0 Old.jpg"`、`reason=artist_absent`，与报告一致。

## F-03 Danbooru 多名标签必须判不确定

- `src/server/identity/work-artist.js:71-86`：`artistTag` 按 `/\s+/` 拆分；两个及以上立即
  `{ ok:false, reason:'artist_uncertain' }`（不查任何名字端点、不写状态）；零个走 `failed()` 临时失败；
  单名返回 `name` 后由存在性闸做精确匹配。与 Y 的 `artistNamesFromTagMap` 同一「多名不取首条」判定。
- **用例**：`946-r17-closures.test.mjs:171`——红态 `artist_absent` 且 D/301 被置失效；
  绿态 `artist_uncertain`、`asked=[]`、D/301 仍 `available`；单名 `DLive` 直调 `resolveWorkArtist` 仍 `ok=true`。
- **附录 A 复放**：`D_MULTI_TAG` 实产 `wire=[["/posts/301.json",0]]`、
  `summary.skipped=[{reason:"artist_uncertain"}]`、`rows=[["D","301","available"]]`，零 `/artists.json` 请求。

## F-04 未过闸的库存名不得成为标准名

- `src/server/wiring/artist-rename.js:78-90`：`standardName` 的快照只放本轮 `verdicts` 中 present 的来源名；
  `ywiki` 仅在同一轮已至少一个来源 present 时参与（能进入本函数即已满足）；库存 `y/d/p` 不再预铺。
  未采样名仍留在身份库，只不参与本次选名。
- **用例**：`946-r17-closures.test.mjs:237`——库存 `y=StoredY`、仅 P 作品；红态改名 `StoredY`，
  绿态 `PixivLive`，且 `resolved=['P:101']`。
- **附录 A 复放**：`UNSAMPLED_Y` 实产 `renamed=1,current=PixivLive`、
  `names={"y":"StoredY","p":"PixivLive"}`、`wire` 仅 `/ajax/illust/101` 与 `/ajax/user/88?full=1`，
  无任何 Y 端点请求，与报告一致。

## F-05 确认链死分支与死字段

- `src/server/identity/artist-existence.js:70-90` 已无 `ports = null` 与 `Array.isArray(ports)`；
  `ports` 为必需入参，`candidates.length === 0 && !initial` → `uncertain('no_port')` 为真实分支
  （`ports: []` 用例与无可用口的生产路径均可达）。
- 已无 `initial.verdict === 'present'` 分支：唯一产出方 `artist-rename.js:62-70` 只在该口已判
  `absent` 时传 `initialObservation`；`initial` 仅用于 `no_port` 判定。
- `checkNamedArtist`（`:37-56`）已删空名校验，唯一调用方 `probe`（`:113-119`）已对非 P 空名
  返回 `missing_name`；精确命中结果（`:51-55`）已无 `id` 字段。
- **用例**：`946-r17-closures.test.mjs:264` 断言源码不含 `Array.isArray(ports)`／
  `initial.verdict === 'present'`／`exact.id`；Y 精确命中无 `id`；`ports: []` 且无首口观测 →
  `uncertain('no_port')`。直调 `confirmArtistAbsence` 的 `946-artist-existence`、
  `946-r7-regressions`、`946-r8-first-port` 均补 `ports`，原有行为断言未放宽
  （如 `946-artist-existence.test.mjs:38-45` 仍断言近似名 `no_exact_match`、精确名 `present`）。
- **未换新死面**：`wrongEndpoint` 有两个真实消费点、一个产出点；`artist_confirmed_absent` 由
  `artist-unavailable.js:24` 实际写入；`sameEndpoint` 仅本文件三处使用；无新增无调用公开面。

## 回归与技术出口

| 命令 | 本轮实际输出 |
|---|---|
| 派单定向命令（`tests/unit/b12/**`、`tests/integration/b12/**`、`egress-whitelist`、`port-pool-switch`） | `tests 194 / pass 194 / fail 0 / skipped 0`，exit 0 |
| 同上再加 `tests/unit/platform/failure.test.js`（r17 报告 §6.2 口径） | `tests 200 / pass 200 / fail 0`，exit 0 |
| `node --test --test-concurrency=1` | `tests 2430 / pass 2429 / fail 0 / cancelled 0 / skipped 1`，exit 0（374.6 s） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`（已实现 153／待依赖 3／未实现 6） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1827` |
| 单文件体积（AGENTS 代码扩展名，>20000 B） | `CODE_COUNT=0` |
| `node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-r17-first-contract.json` | `SNAPSHOT modules=445 seq=252/2 missing=0 state=20` |
| 附录 B `MAIN_normal` | `["observe","HTTP 200 before qualification","qualify",["/ajax/illust/101",7911],["/ajax/user/88?full=1",7911],"refresh"]`，根 `New`，exit 0 |
| 附录 B `MAIN_rename-error` | `["observe","HTTP 200 before qualification","qualify","rename-query-error","fixture-folder-query","refresh"]`，根 `Old`，exit 0 |

## 红态复核

`D:\tmp\b12-r17-red.log` 实存：`tests 5 / pass 0 / fail 5`。五条失败点逐条吻合：
F-01 `rejected.ok` 实为 `true`（非请求端点响应被当成成功）、F-02 rows 为 101／102 置失效而 103 未动、
F-03 `artist_absent`、F-04 `StoredY`、F-05 源码命中 `Array.isArray(ports)`。绿态由本轮定向
`946-r17-closures` 5/5 与上述复放共同确认。

## 警告（不阻断）

- **W-01 报告红态措辞不准**：r17 报告 §1／§6.1 称 F-01 红态为「`outcome` 仍是 `off_domain`
  （`true !== false`）」，但 `off_domain` 全仓不存在；红日志的实际首个失败是
  `946-r17-closures.test.mjs:75` 的 `assert.equal(rejected.ok, false)`，实际 `true`——即非请求端点
  的 200 正文被当作 `ok`。根因与结论不变，建议下轮把红态描述改成实际断言，便于追溯。
- **W-02 存量记账滞后（派单禁改）**：`artifacts/B12/debt.md:15` 仍把 `confirmSourceDeletion` 列入
  「无生产调用方」，与 `artist-unavailable.js:24` 的生产调用不符。本轮派单明确禁止改
  `debt.md`／`fill.json`，故不计施工缺陷；收口时随账目刷新一并处理（沿用 r5 W-01）。

## 五条判据核对

1. **功能完整**：F-01…F-05 各有 `文件:行`、用例名与复放实际输出；定向 194/194（200/200）、
   全量 2430/2429/0/1；`export-contract --seqs 946,832 missing=0`；未新增欠账，未改账目文件。
2. **模块化**：端点核验只在 `http-get.js:231` 一处、故障名只在 `failure.js:45` 一处映射；
   选行只在 `artist-unavailable.js`，归属读面经组合根注入，wiring 不 import 归属域
   （dependency-direction 6/6）；无新增 `extends`；`@state-holder` 仍 20 项，未新增模块级可变状态；
   `CODE_COUNT=0`。
3. **禁止补丁套补丁**：`off_domain`→`wrong_endpoint` 是同一判定的改名与加严，不并存两套；
   目录选行整段替换为归属选行，未留兼容分支；确认链死分支直接删除，未换成另一组死面。
4. **禁止给不存在的东西加判定**：`wrongEndpoint` 有真实消费（P 适配器、存在性探针）； 
   `artist_confirmed_absent` 是真实永久输入并经 `classifyOutcome` 登记；未新增无调用公开面；
   删除的四项均确认无生产路径。
5. **良好的修改空间**：后续新增身份请求经 `httpGet` 即自动获得端点核对；改选行口径只动
   `artist-unavailable.js` 一处；改选名口径只动 `standardName` 一处；目录成员与归属不再混用。

M3_R17_FIRST_END: closed=5/5 fail=0 warn=2
