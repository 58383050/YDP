# 一审（增量）：B12 M3 r4

范围：只判 F-02 第 3 轮（时序重设计）是否闭合，兼核 W-11／W-5、语义收口与全量偶发归因；已通项不重开。候选 `artifacts/B12/m3-r4.md`，代码为当前工作区未提交状态。

**结论：FAIL / 1。** F-02 未闭合：惰性 `getPorts` 本身成立，但改名作业仍在**装配时**由 `setTimeout(fn, 0)` 启动，早于 `main.js` 的 `qualifyPixivPorts`；作业以 `no_port` 跳过全部画师后**不再重跑**，生产上存在性请求仍为 0、`absent` 仍不可达。交付用例用手工 `job.run()` 绕过了这次自动调度，且其 `schedule: () => {}` 被装配函数忽略，故绿态不能证明生产时序。

## 阻断

### F-02 生产启动序：作业在资格登记前跑完且不重跑，`absent` 仍不可达

- `src/server/main.js:392-399` 在 `server.listen` 回调里调用 `createStartupArtistRenameWiring(...)`，返回值不接收；端口资格在 `:400-404` 才经 `portObserver.observeExits()` → `authorization.qualifyPixivPorts(auth.accountUid)` 登记。
- `src/server/wiring/startup-artist-rename.js:38` 把调度硬编码为 `schedule: (fn) => setTimeout(fn, 0)`；`:23` 的函数签名不接收 `schedule`。`src/server/wiring/artist-rename-startup.js:50-52` 立即把 `job.run()` 排进该调度。
- 作业运行时刻 `pool.existencePorts()` 仍为空：`src/server/wiring/artist-existence-control.js:10` 的 `precheck()` 返回 `uncertain('no_port')`，`src/server/wiring/artist-rename.js:34-37` 对每个画师直接以 `no_port` 跳过，作业结束；`main.js` 不保存作业句柄，`qualifyPixivPorts` 完成后也没有第二次 `run()`。
- 用真实 `createPortPool()` 按 `main.js` 顺序（装配 → 等自动运行 → 登记资格 → 再等）自跑：

```text
$ node --input-type=module -   # 真实 wiring + 真实池，未手工调用 job.run()
{
  "scheduleParamHonored": false,
  "afterAutoRun":  { "existenceCalls": 0, "states": [], "published": 0 },
  "afterQualify":  { "existenceCalls": 0, "controlCalls": 0, "states": [], "published": [] }
}
```

  资格登记后仍为 0 次存在性请求、0 次改名、0 次状态写入——作业已经跑完，没有任何重跑路径。
- 交付用例为何是绿的：`tests/unit/b12/946-composition-ports.test.mjs:87-90` 先装配、`:89` 登记资格、`:90` **手工** `await job.run()`；装配时自动排入的那次运行既未被等待也未被断言。`:78` 的 `schedule: () => {}` 传给了不接收该参数的装配函数，探针实测 `scheduleParamHonored=false`，自动运行实际仍在 `setTimeout` 上发生。手工运行能在微任务内跑完，早于定时器，所以断言不抖；但这**不是** `main.js` 的生产顺序。
- 与 r3 的差别只是故障形态：r3 是“快照为空 → `uncertain` → 继续改名（能改名、判不了 `absent`）”；本轮变成“空供给 → `no_port` → 全部跳过、永不重跑（既不改名也判不了 `absent`）”。r4 报告 §1“作业只在端口资格登记之后才允许判定 `absent`”在代码层面成立，但生产上作业根本没有在登记之后运行过，946 的启动自动改名在生产上是空转。
- 违反最高要求 1（946 的“画师不存在”在服务里无生产可运行证据）与最高要求 3 的单一时序落点（调度触发点仍早于资格，未形成唯一可工作的时序）。建议：把作业句柄交回 `main.js`，在 `qualifyPixivPorts` 之后（`:404` 的 `.then`）再 `job.run()`；或让装配函数接收并转交调度，由组合根在资格完成后触发。用例必须让**自动调度**自己跑（不再手工 `run()`），断言存在性请求 > 0 且判 `absent`。

## 警告

### W-01 红态描述与交付用例不符：第三条不是“挂起超时”

- 交付用例 `tests/unit/b12/946-composition-ports.test.mjs:122` 先登记资格、`:125` 才装配，因此 r3 形态的“装配时快照”并非空，第三条不可能因空快照挂起。
- 按 r3 报告的落点把当前 `src` 复制到 `D:/tmp/b12-m3r4-red` 并回退三处（装配时快照／快照闭包／只跳过 `absent`）后复跑同一用例：

```text
$ node --test --test-reporter=spec --test-timeout=4000 tests/unit/b12/946-composition-ports.test.mjs
✖ 946 生产时序：...  AssertionError: [] !== [7911,7912]        # 与报告一致
✖ 946 资格登记前跑真实池作业：...  test timed out after 4000ms   # 与报告一致
✖ 946 真实池已登记但对照来源名为空：...
    reason: 'identityRepo.nameSourceOrder is not a function'    # 不是挂起
```

- 第三条的真实红态是“继续改名 → `resolveStandardName` 取 `nameSourceOrder` 抛错”，不是 `pool.acquire` 挂起；报告“第二、三条均因装配时快照为空而挂起”对第三条不成立。三条用例在修复前确实全红（不是空用例），故记 WARNING 而非 F；但红态证据须据实改写。

### W-02 W-11 未完全闭合：`outcome` 仍可带未登记名

- `src/server/platform/failure.js:19-32` 的 `classifyOutcome` 只登记 `timeout/connection/read_failed/http_403/http_429/http_401/requires_login/scan_missing/source_confirmed_deleted` 与 `http_5xx`；`outcomeFromResponse`（`:38-46`）对其它状态返回 `http_<status>`。
- `src/server/platform/adapters/pixiv.js:61` 原样透传 `res.outcome`，`src/server/identity/work-artist.js:5-16` 原样写进 `outcome`。实测：

```text
$ node -e "...resolveWorkArtist({source:'P', clientFor:()=>({fetchIllust:async()=>({ok:false,outcome:'http_404'})})})..."
resolved= {"ok":false,"reason":"temporary",...,"outcome":"http_404"}
classify THROW: unknown_outcome:http_404
```

- 因此“`outcome` 必须是 `classifyOutcome` 已登记名”未成立（删除作品/错误 id 的 404 是真实生产输入）。该字段目前无生产消费方（`src/server/identity/artist-rename-service.js:13` 丢弃 `outcome`；`rg resolveWorkArtist` 仅此一处调用），故不阻断；按最高要求 4，建议在没有消费方前删掉该字段，或在返回前只保留 `classifyOutcome` 接受的值。

### W-03 测试接缝失效：`schedule` 覆盖被装配函数静默忽略

- `tests/unit/b12/946-composition-ports.test.mjs:78` 传 `schedule: () => {}`，`src/server/wiring/startup-artist-rename.js:23` 的签名不接收该键，`:38` 固定写 `setTimeout(fn, 0)`；探针 `scheduleParamHonored=false`。
- 后果：用例无法关掉自动运行，当前只靠“手工 `run()` 先于定时器完成”侥幸不抖；一旦反查/存在性路径引入真实异步，同文件会出现双跑。修法同 F-02：让装配函数接收并转交调度，或删掉用例中的无效参数并显式覆盖自动调度路径。

### W-04 全量偶发归因：不归本轮 Diff，但属常驻稳定性问题

```text
$ node --test --test-reporter=tap
not ok 805 - B08-1051 限流、服务端错误的来源等待不出 C04；断网转为限流后卡片撤下
# tests 2356
# pass 2354
# fail 1
# skipped 1
```

- 三次全量（报告两次 799／945，本次 1051）落在三个不同用例；单测复跑均全绿：`799-cross-work-reuse` 3/3、`945-archive-confirmed-bulk` 1/1（连跑 3 次 3/3）、`1051-offline-source-wait` 4/4。
- 三者 import 面均不含本轮文件（`port-pool.js`／`artist-existence.js`／`wiring/*`／`work-artist.js`）；`rg "port-pool" src/server/download src/server/account-health src/server/http` 零命中；`cfMitigated` 的唯一消费方是 `src/server/identity/artist-existence.js:12`，与三者路径无关。
- 共享资源排查：三例均用 `mkdtempSync` 唯一临时目录、`listenFree` 临时端口，无固定端口/共享目录；`tests/integration/restore/_fixture.js:24-26` 的 `until()` 是 800 次 `setImmediate` 的**轮次预算**（非墙钟），CPU 饥饿时会先耗尽；`tests/integration/notifications/1051-offline-source-wait.test.js:28-32` 的 `closedOrigin()` 先占端口再关闭、之后仍用该地址（跨进程并行时可能被别的测试文件重新绑定，使“连接失败”不再失败）。本次全量期间另有独立探针在跑（额外负载），故本次失败更可能是负载敏感而非确定性缺陷。
- 结论：不能归因本轮改动（不按 F 计）；但“每次全量随机 1 fail”是既有测试夹具的稳定性欠账，建议另立欠账修 `until` 轮次预算与 `closedOrigin` 端口占用方式。

## 已核通过（不重开）

- **唯一时序模型**：`rg -n "existencePorts" src` 仅 `src/server/wiring/startup-artist-rename.js:28` 一处惰性 `() => pool.existencePorts()`；`artist-existence-control.js:10` 在检查时求值，`artist-rename-startup.js:21-27` 在 `confirmArtistAbsence` 前求值。无第二套“装配时快照”。
- **资格前行为**：真实池未登记时 `precheck` 返回 `no_port`，作业不中断、0 请求、0 状态写入（`tests/unit/b12/946-composition-ports.test.mjs:101-117` 绿）。
- **对照缺失**：已登记 + `currentSourceNames()` 为空时 `control` 直接 `uncertain('no_control')` 不发请求（`artist-existence-control.js:5-9`；用例 `:119-135` 绿，存在性 2 次、对照 0 次）。
- **三条用例无桩**：组合用例用真实 `createPortPool()`，无 `exists`／`existencePorts` 替身（`rg "exists\s*:"`、`rg "existencePorts\s*:"` 均 0 命中）；替身只有出网 `httpGet` 与客户端工厂。
- **语义收口**：`src/server/wiring/artist-rename.js:66-67` `absent`／`uncertain` 均跳过、不改名不写状态；用例名与断言一致（`tests/unit/b12/946-production-injection.test.mjs:43-92`）；自动改名唯一入口是 `createStartupArtistRename`，唯一调用方是启动装配，无第二生产路径直接改名（`http/routes.js:101` 是用户手工改名，属 832 的另一业务规则）。
- **W-5**：`rg "poolWithPorts|existencePorts:" tests` 零命中，stub 池组合用例已删除。
- **W-1**：`src/server/platform/port-pool.js:248-251` 只 `ports.get(port)`，`portAvailableForTask`（`:122-128`）纯读；不登记新口、不改资格。
- **W-2**：`rg "ports = \[\]"` 零命中；`artist-existence.js:60` 无默认 `ports`，缺供在装配处显式判定。
- **W-3**：端口上限唯一来源 `LIMITS.MAX_ALTERNATE_PORTS`（`port-pool.js:246`、`artist-existence.js:61`），字面量 `4` 不再出现在两处。
- **单文件体积**：`COUNT=0`（`src,tests` 超 20000 B 的源码文件 0 件）。

## 复跑记录（实际输出）

```text
$ node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" "tests/unit/platform/egress-whitelist.test.js" tests/unit/platform/port-pool-switch.test.js
# tests 120 / pass 120 / fail 0 / cancelled 0 / skipped 0

$ node --test --test-reporter=spec tests/unit/b12/946-composition-ports.test.mjs
✔ 946 生产时序：真实池装配在先、资格登记在后，检查时取到口并判 absent
✔ 946 资格登记前跑真实池作业：空供给落 uncertain，不改名不中断
✔ 946 真实池已登记但对照来源名为空：不发对照请求，作业落 uncertain
# tests 3 / pass 3 / fail 0

$ node --test --test-reporter=tap tests/integration/restore/799-cross-work-reuse.test.js
# tests 3 / pass 3 / fail 0

$ node --test --test-reporter=tap tests/integration/b12/945-archive-confirmed-bulk.test.mjs
# tests 1 / pass 1 / fail 0
```

（全量 2356/2354/1/1 见 W-04；`D:/tmp/b12-m3r4-red` 为红态重建副本，不改工作区。）

M3_R4_FIRST_END: closed=0/1 fail=1 warn=4
