# 一审（增量）：B12 M3 r8

**结论：4/4 闭合，0 条阻断，3 条观察（均不改判定）。**

审核对象：`artifacts/B12/m3-r8.md` 对 `artifacts/B12/review/m3-r7-first.md` 的 F-03、W-01、W-02、W-04 的整改。候选＝HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04` 上的当前未提交工作区；Node `v24.21.0`。只核本轮四条与直接消费方，已通九条不重开。

口径：逐条自跑命令；`文件:行` 按当前工作区。另用 `D:/tmp` 下的独立探针复现关键行为（不写仓库）。

## 阻断项

无。

## 逐条复核

### F-03 · 存在性首口＝反查获授端口 ✓

- **端口回传**：`src/server/identity/artist-rename-service.js:13` 取本次 `egress.port`，`:25`（P 命中）、`:34`（P 用户查询失败）、`:40`（Y/D）三条返回路径都带顶层 `port`。
- **首口消费**：`src/server/wiring/artist-rename.js:63,71,84` 收集首次反查口 `reversePort` 并随 `exists` 目标下传；`src/server/identity/artist-existence.js:65-69` 以 `target.reversePort` 为首口，其余口去重后补位。
- **存在性不再自取口**：`src/server/wiring/artist-rename-startup.js:24-38` 的存在性闭包只调 `confirmArtistAbsence`；全 `src/server/wiring` 仅 `:43` 一处 `pool.acquire`（反查用），存在性侧无 acquire/release。
- **只有一种关系**：反查槽位在 `artist-rename-startup.js:50` 的 `finally` 释放，端口经结果回传；不存在「槽位持有到存在性结束」的第二条路径，二者未混用。
- **用例**：`tests/unit/b12/946-r8-first-port.test.mjs:55`（脚本化池先 7912 后 7911，断言 `acquired=[7912]`、`probePorts[0]===lookupPorts[0]`）、`:95`（真实池占满 7911 的 AJAX 槽，首口 7912）。两条均通过。
- **独立探针**（池列表故意只给 `[7911]`，反查授 7912）：

```text
{"acquired":[7912],"lookupPorts":[7912],"probePorts":[7912,7911],"result":{"renamed":0,"skipped":[{"artistId":1,"from":"旧名","reason":"artist_absent"}]}}
```

  证明首口来自回传的 7912，而不是 `existencePorts()` 的列表首项 7911；若存在性二次取口，`acquired` 会多出 7911，用例即红。

### W-01 · 对照按 artistId 排除目标 ✓

- **排除键**：`src/server/wiring/startup-artist-rename.js:13-28` 的 `controlArtist(identityRepo, platform, excludeArtistId)` 在 `:17` 以 `artist.id === excludeArtistId` 跳过目标，不再比较名字；`:37` 与 `src/server/wiring/artist-rename-startup.js:32` 把 `target.artistId` 作为排除键传入。
- **两画师用例**：`tests/unit/b12/946-r8-first-port.test.mjs:133` 断言除目标候选名 `NewY` 外的唯一请求是另一画师的 `{path:'/artist.json', name:'ControlY'}`，目标判 `artist_absent`；通过。
- **同一画师不得既被检又作对照**（独立探针：库中只有目标画师 id=1，站点对旧名 `OldY` 可查到）：

```text
artist rename skipped: 1 artist_uncertain
{"requests":["NewY"],"result":{"renamed":0,"skipped":[{"artistId":1,"from":"OldY","reason":"artist_uncertain"}]}}
```

  只有目标候选名 `NewY` 一条请求，未把目标自己的 `OldY` 当对照；无对照时落 `uncertain`，不产生假 `absent`。

### W-02 · 口数上限单一出处 ✓

- **唯一成形处**：`src/server/platform/port-pool.js:39` 导出 `EXISTENCE_PORT_COUNT = 1 + LIMITS.MAX_ALTERNATE_PORTS`；`:215` 的 `existencePorts` 默认值引用它。
- **判定侧引用**：`src/server/identity/artist-existence.js:3` 改为从 `port-pool.js` 导入，`:63` 的 `maxPorts` 默认值引用它；文件内已无 `LIMITS` 引用。
- **全仓检索**：`rg "MAX_ALTERNATE_PORTS|EXISTENCE_PORT_COUNT" src` 只剩 `limits.js` 的值定义、`port-pool.js` 的成形与 `artist-existence.js` 的引用；`port-pool.js:269` 的 `switchPort` 用备用口数是换口规则，不是存在性口数。
- **6 口只查前 5**：`tests/unit/b12/946-r8-first-port.test.mjs:181` 传 `[7911…7916]`，断言 `checked=[7911,7912,7913,7914,7915]` 且判 `absent`；通过。旧值 4 会红。

### W-04 · 死字段与不可达兜底 ✓

- **`observation.port` 无残留**：`rg "observation" src` 在改名链只剩 `artist-rename-service.js:26,35` 的 `{verdict,reason}` 与 `artist-rename.js:62,70,78` 的判决读取；`artist-existence.js` 的 `observation` 是逐口探测结果变量，不是结果字段。
- **不可达兜底已除**：`src/server/wiring/artist-existence-control.js:6` 只留 `const control = (artist) => probe({ ...artist, egress: { kind: 'direct' } })`，原 `artist ?? findControl?.()` 分支已消失，且未在该处换成新兜底。
- **用例**：`tests/unit/b12/946-r8-first-port.test.mjs:201` 断言 Y 路径顶层 `port=7912` 且无 `observation` 字段、P 路径 `observation={verdict:'present'}`；`:220` 断言 `control(artist)` 只按传入对象出网、不咨询 `findControl`（桩被调用即抛错）。均通过。

## 越界写核实

- `git status --porcelain -- artifacts/B05/m5/build/contract-snapshot.json` → 空输出。
- 内容与 HEAD 原字节一致：

```text
work=b94e27ace7cf2cc32676e248fcaec3a76eef6dec
HEAD=b94e27ace7cf2cc32676e248fcaec3a76eef6dec
MATCH
```

- 22:30 后全仓（排除 `.git`）改动文件只有：`artifacts/dispatch/B12-m3-r8.md`（派单）、7 个 `src/server/**` 文件、3 个 `tests/unit/b12/**` 文件、上述 `contract-snapshot.json`（已还原）、`artifacts/review-dispatch/B12-m3-r8-first.md`（派单）、`artifacts/B12/m3-r8.md`（报告）。未见其他越界写。
- 账目文件未被本轮触碰：`artifacts/B12/fill.json`、`rule-table.md`、`debt.md` 的 mtime 停在 17:49，`rulings.md` 停在 01:21。

## 契约更新是否放宽

- **`946-composition-ports.test.mjs`**：与 r6 快照 `D:/tmp/b12-m3r6-old/...` 的累计 diff 为 `12 insertions / 6 deletions`，全部落在 `fixture()` 与 `probeHttp()`：目标来源名改为按 `artistId` 返回、增加画师 id=2、增加 `transaction/listAccounts/nameSourceOrder` 与 `renameArtistFolderWithIdentity`、对照端点由 Y 的 `/artist.json?name=` 改为 P 的 `/ajax/user/9001`。**断言行零改动**：`steps`、`existenceCalls` 端口序列、`controlCalls.length===1`、完整 `result` 深等、`states=[]` 原样保留。属形态适配，强度未削弱。
- **`946-r7-regressions.test.mjs`**：无 r8 前副本可 diff；当前 F-09b（`:295` 起）断言仍为 `renamed=1`、`existsCalls=0`，注入的 `port` 本来就不在断言面内，改为顶层 `port` 只是跟随新契约，未削弱可观察断言。

## 观察项

- **W-1（残留死兜底，非本轮引入）**：`src/server/identity/artist-existence.js:65` 的 `target.egress?.port` 与 `:76` 的 `target.controlArtist` 两档都没有生产调用方（`rg` 仅见参数注入，无 `target` 属性写法）；前者报告已自述「本轮未改」，后者未提。r7 一审引用的「`:66` 首口」与「`:77-86` 对照兜底」正是当前 `:65`/`:76-85`（r8 删掉一行本地常量后行号前移 1），说明两档在 r7 已存在、r8 未新增，不是本轮把 W-04 的兜底换了个地方，故不判 FAIL；建议下一轮与 W-04 同类清理。
- **W-2（报告描述不全）**：`946-composition-ports.test.mjs` 的改动不止「单画师→双画师」，还把对照平台从 Y 切到 P 并补了 `listAccounts/nameSourceOrder/transaction`。断言未变，不构成放宽，但报告应写明平台切换。
- **W-3（守卫判别力）**：W-04 的 `:220` 守卫在旧实现（`artist ?? findControl?.()`）下也能通过——传入 `artist` 时旧分支同样不咨询 `findControl`；删除该不可达分支只能靠代码面核对，报告已如实说明「没有行为红态」。

## 技术出口（自跑）

| 项 | 命令 | 实际输出 |
| --- | --- | --- |
| 派单定向 | `node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | `# tests 141 / # pass 141 / # fail 0 / # skipped 0` |
| B12 子集 | 同上前两组 glob | `# tests 132 / # pass 132 / # fail 0` |
| 全量 | `node --test --test-reporter=tap` | `# tests 2377 / # pass 2376 / # fail 0 / # cancelled 0 / # skipped 1` |
| 单文件体积 | 按钩子扩展名集过滤 `src,tests` | `COUNT=0`；`main.js=19553 B` |
| 越界文件 | `git status --porcelain -- artifacts/B05/m5/build/contract-snapshot.json` | 空；与 HEAD blob 哈希一致 |

## 最高要求五项表态

1. **功能完整**：四条均有可运行证据（F-03 `946-r8-first-port.test.mjs:55,95`＋独立探针；W-01 `:133`＋单画师探针；W-02 `:181`；W-04 `:201,220`），seq 946/832 未丢覆盖，全量 0 fail。
2. **模块化**：依赖仍单向（wiring → identity → platform），本轮无新增 `extends`、无新增模块级可变状态；存在性不再跨模块取端口，`control` 只消费调用方传入的对照对象。
3. **禁止补丁套补丁**：反查端口只有 `resolveNames` 顶层 `port` 一处权威；口数上限只在 `port-pool.js:39` 一处成形；对照排除只有 `artistId` 一个判据；未新增旁路或兼容层。
4. **禁止给不存在的东西加判定**：`observation.port` 与 `artist ?? findControl?.()` 已除；残留两档死兜底见 W-1，属本轮之前的存量，已登记。
5. **必须留下良好的修改空间**：本轮改动集中在 7 个源文件与 3 个用例文件；端口、口数上限、对照排除键各只有一处表示。

M3_R8_FIRST_END: closed=4/4 fail=0 warn=3
