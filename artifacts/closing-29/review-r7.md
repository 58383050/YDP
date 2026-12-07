# CLOSING-29 独立二审 r7

B02 / seq 1098。以 `artifacts/closing-29/review-r6.md` 为同席位基线，复核 F-04、`rem-r7.md`、本轮差异和直接消费方。F-04 对应的限流义务为 seq 92 G-CAND-98（`G_CURRENT_EFFECTIVE_CLEAN.json:597,600`）及 seq 821 GM-196（`GM_F14.json:1`）。

## 1. 候选与独立门禁

HEAD `256f6a5eeab1879c566c39f10041622962b3c806`。按 r6 的范围，取 `src/`、`tests/`、`artifacts/B01`、`artifacts/B02`、`artifacts/acceptance` 相对 HEAD 的改动和未跟踪文件，按 UTF-8 路径排序，散列路径、NUL 和文件内容的 SHA-256 原始摘要。开审 `FILES=144 SHA256=49a7139e16420195e4f87dd6e83b614916766ef8920dee8b5099b2fdbb038a51 INDEX_COUNT=0`。

以 r6 报告落盘时间与整改报告交叉定位 13 个增量文件。生产侧为封面 `fetcher.js`、`generator.js`，下载 `domain.js`、`runner.js`、`transfer.js`、`worker.js`，平台 `port-pool.js`、`request-chain.js`。配套为共用池切换用例、两条响应顺序回归所在的新文件和三个账目文件。

| 独立命令或检查 | 实测结果 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap tests/unit/platform/port-pool-switch.test.js tests/integration/closing29/1098-f04-cooldown-authority.test.mjs tests/integration/closing29/1098-f04-cooldown-consumers.test.mjs tests/integration/closing29/1098-f04-late-429-recheck.test.mjs` | 16 tests / 16 pass / 0 fail，exit 0 |
| 扩大定向，串行 TAP | 166 文件，447 tests / 446 pass / 0 fail / 1 skipped，166417.7203 ms，exit 0 |
| `node --test --test-concurrency=1 --test-reporter=tap` 全量 | 2912 tests / 2911 pass / 0 fail / 1 skipped，910755.9095 ms，exit 0 |
| 源码及测试的单文件体积 | 12 种钩子后缀共 1502 件，`CODE_COUNT=0 MAX=19926`。`port-pool.js` 19014 B，`request-chain.js` 2064 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2053`，exit 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0，exit 0 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B02 artifacts/acceptance` | exit 0 |

扩大定向包括 `tests/integration/{closing29,cover,download}`、`tests/unit/{cover,download,platform,arbitration}` 下的测试文件，另加平台 seq 92–94 和预览 `95-cooldown-arbitration.test.mjs`。扩大定向及全量的唯一跳过均为 `tests/unit/platform/port-qualification.test.js:204` 的既有 r5 B1 监听故障夹具，运行时报告全部候选口被外部占用，无法构造监听故障条件。全量结束后复算候选指纹与开审一致，四支校验器和需求包核查再次通过。

## 2. F-04 未闭合 · 进入共享池等待后丢失原口约束

整改用例 `tests/integration/closing29/1098-f04-late-429-recheck.test.mjs:183,187` 独立通过。后到的 429 在第 1 秒将 7911 的冷却延长至第 61 秒，先失败项的定时回调在第 30 秒仍可读取最新期限。两条用例均验证了无提前 HTTP 请求、按剩余 31 秒重排和第 61 秒恢复。

**阻断依据。** G-CAND-98 明确要求 429 遵守 GM-196 冷却且禁止改口绕过。当前检查位于调度排期，进入共享池等待后，原获授口约束被丢弃。用同一账号的两个合格口、真实三槽上限、两次环回 HTTP 429 和真实消费链调换失败顺序，两个反例均稳定出现。属于 `REVIEW.md` §1.1、§1.2、§1.5。

| 相对第一条 429 | 可复现事件 |
| --- | --- |
| 0 ms | 两个初次请求均来自 7911。先收到的 429 带 `Retry-After: 6`，该任务排定 6 秒重试。另一请求仍在途。 |
| 6000 ms | 旧期限到期。此时两个合格口的普通图片槽均满。先失败项通过定时回查进入共享池等待，`handle.position() === 0`，HTTP 请求数仍为 2。 |
| 7000 ms | 7911 上的第二条 429 带 `Retry-After: 60`，把 7911 冷却延长至 67000 ms。确认候选只剩 7912，重试还在等待。释放 7912 的一个槽后，封面或正式原图立即从 7912 发出第三个 HTTP 请求。原图先失败的轮次随后完成落盘，盘上原字节与供应 PNG 一致。 |

- 封面 · `src/server/cover/generator.js:183–191` 回查为零后删除重试条目，只传作品和页键。`src/server/cover/fetcher.js:33–53` 以初始 `onlyPort = null` 入池，等待请求未携带原 429 端口。
- 正式原图 · `src/server/download/runner.js:27–48,117–129` 回查后把任务恢复为可执行状态，执行循环只把下载任务传给 `transfer`。`src/server/download/transfer.js:99–119` 同样以 `onlyPort = null` 入池。
- 公共仲裁 · `src/server/platform/port-pool.js:112–121,193–207` 正确地先更新 7911 的冷却，再释放槽位。`:250–269,353–365` 只按候选口自身是否可用决定授槽。入池等待者缺少原 429 端口，7912 释放槽位后即可拿到该重试。两条链均绕开了 `:404–406` 的 429 禁换口规则，因为是重试重新入池。

生产装配使用同一个池实例，见 `src/server/main.js:117,217–227`、`src/server/http/routes.js:150–161`。正式下载的回查由 `src/server/download/domain.js:105–133` 装配，`worker.js:53` 转发给执行器。复现中的注入与上述调用面一致。

改动中的 `request-chain.js` 通过 `port-pool.js:423–433` 注入既有操作，导出面只有 `createRequestChain`，生产引用仅此一处。现有普通预览、平台刷新、作品取件和启动探测仍使用原 `pool.run` 接口。定向复核覆盖线路失败最多四个备用口、授权失败不换口、429 不走同链换口。本项失败发生在封面和下载的跨重试入池边界。

## 3. 账目与五项判据

内存运行导出器，`REGENERATED_MATCH B02 true`。验收矩阵 555 行，其中第 93 行 G-CAND-98 的实现位置、证据与状态和 B02 seq 92 一致。`artifacts/B02/fill.json:72–77,402–407` 与 `rule-table.md:21,64` 已指向当前实现和两条新增用例。F-04 的排队反例证明这两条账目中的冷却义务仍未被完整验证。

内存归属快照 `SNAPSHOT modules=499 seq=294/5 missing=0 state=29`，范围 92、93、94、95、1098。`port-pool.js:46` 登记端口池状态，冷却只在池内维护。封面取件、封面调度、正式传输、下载执行各自通过公开接口或者注入函数连接。拆出的请求链输出随该执行职责一并失效，未引入继承或模块级可变状态。

1. **功能完整 · FAIL。** seq 92／821 的已排期重试在延长期内仍能实际改口，封面、正式原图各有反例。
2. **模块化 · FAIL。** 依赖方向、职责、继承、状态登记和体积检查通过。从调度器到共享池的契约在真正授槽前丢失原口冷却约束。
3. **禁止补丁套补丁 · FAIL。** 冷却写入和头解析各有单一权威。排期回查询问一次后，重新入池的两个消费者都可绕开仍然生效的 429 约束。
4. **禁止给不存在的东西加判定、校验 · PASS。** 新增的 `cooldownRemaining` 有封面和下载生产读点，`retryPort` 有下游重试读点，拆出的请求执行器由池实际装配。
5. **必须留下良好的修改空间 · PASS。** 端口的冷却截止值和头值解析仍各自集中在一处，本轮没有新增第二套时钟或限流参数。

## 4. 独立复现

在仓库根目录运行以下 PowerShell 命令。在内存替换现有夹具的调度顺序，把第一条 `Retry-After` 设为 6 秒，实际等待 6 秒后入池，再等 1 秒发出另一条 429，满足 `cover/fetcher.js:11` 的 20 秒请求时限。槽位由真实池授予，HTTP 只访问环回地址。最后一条断言检查实际重发是否早于延长后的截止时间。

```powershell
$OutputEncoding = [Text.UTF8Encoding]::new($false)
$p = 'tests/integration/closing29/1098-f04-late-429-recheck.test.mjs'
$src = (Get-Content -Encoding utf8 -Raw -LiteralPath $p).Replace("../../../","./").Replace("../../unit/","./tests/unit/").Replace("const FIRST_RETRY_MS = 30_000;","const FIRST_RETRY_MS = 6_000;")
$fixture = @'
    release[first].resolve(FIRST_RETRY_MS / 1000);
    await failures[first];
    assert.equal(timers[first].ms, FIRST_RETRY_MS);
    const wallStart = performance.now();
    const acquire = pool.acquire;
    async function occupy(port, count) {
      const held = [];
      for (let i = 0; i < count; i += 1) {
        held.push(await acquire({
          kind: 'image', category: 'original', tier: 'download', accountUid: 'u1', batchCount: 0,
        }, { onlyPort: port }).wait);
      }
      return held;
    }
    const alt = await occupy(7912, 3);
    await new Promise((resolve) => setTimeout(resolve, FIRST_RETRY_MS));
    now = START + FIRST_RETRY_MS;
    const primary = await occupy(7911, 2);
    const entered = Promise.withResolvers();
    pool.acquire = (task, options) => {
      const handle = acquire(task, options);
      entered.resolve(handle);
      return handle;
    };

    timers[first].fn();
    const handle = await entered.promise;
    assert.equal(handle.position(), 0);
    assert.equal(requests.length, 2);
    assert.equal(pool.cooldownRemaining(7911), 0);

    await new Promise((resolve) => setTimeout(resolve, 1000));
    now += 1000;
    release[second].resolve(LATER_RETRY_MS / 1000);
    await failures[second];
    assert.equal(pool.cooldownRemaining(7911), LATER_RETRY_MS);
    assert.equal(handle.position(), 0);
    assert.equal(requests.length, 2);
    const afterSecond429 = pool.detailPorts({ accountUid: 'u1', capacity: false }).map(({ port }) => port);
    assert.deepEqual(afterSecond429, [7912]);

    alt[0].release({ ok: true });
    await (first === 'cover' ? coverWritten.promise : originalSettled[1].promise);
    const wallMs = Math.round(performance.now() - wallStart);
    const originalStatus = repo.getTask(task.id).status;
    if (first === 'original') {
      assert.equal(originalStatus, 'completed');
      assert.deepEqual(fs.readFileSync(path.join(root, 'artist', 'original.png')), png);
    }
    const deadline = now - START + pool.cooldownRemaining(7911);
    console.log('F04_AFTER_QUEUE', JSON.stringify({ first, deadline, afterSecond429, requests, originalStatus, wallMs }));
    for (const grant of [...primary, ...alt.slice(1)]) grant.release({ ok: true });
    assert.ok(requests.at(-1).at >= deadline, '同口冷却延长后不得提前从另一口实际重发');
'@
$from = $src.IndexOf('    release[first].resolve(FIRST_RETRY_MS / 1000);')
$to = $src.IndexOf('  } finally {', $from)
if ($from -lt 0 -or $to -le $from) { throw 'Cannot locate fixture' }
($src.Substring(0, $from) + $fixture + [Environment]::NewLine + $src.Substring($to)) | node --input-type=module -
exit $LASTEXITCODE
```

封面现场 `first=cover`、`deadline=67000`、`afterSecond429=[7912]`，第三个请求为 `{"kind":"cover","port":7912,"at":7000}`。正式原图现场 `first=original`，同一截止时间和候选口，第三个请求为 `{"kind":"original","port":7912,"at":7000}`，`originalStatus=completed`。两次断言均报 `同口冷却延长后不得提前从另一口实际重发`，`2 tests / 0 pass / 2 fail`，exit 1。两次墙钟实测为 7066、7075 ms。两个首次请求的先后顺序可互换，端口均为 7911。

## 5. 结论

定向、全量、体积、四支校验器和需求包门禁通过。F-04 仍阻断，封面和正式原图进入共享池后，授槽未受原口延长后的冷却约束，两种响应次序均实际提前改口重发。r5 至 r7 连续出现原口冷却约束未覆盖实际重发的问题，适用 `REVIEW.md` §4.1 的同根因熔断。

CLOSING29_AUDIT_R7: FAIL
