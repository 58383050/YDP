# CLOSING-29 独立二审 r8

B02 / seq 1098。以 `review-r7.md` 为基线，核查 F-04、r8 差异和直接消费方。

## 候选与独立门禁


开审候选为 HEAD `256f6a5eeab1879c566c39f10041622962b3c806`。按 r7 相同范围与排序算法得到 `FILES=145 SHA256=1a54be44865b33798e2066f091040e4a33d172b59fb5f860cc9bc91c8ca2e00b INDEX_COUNT=0`。以 r7 报告落盘时间和整改报告核对，本轮改动为六个生产文件（端口池、封面取件与调度、正式原图传输、下载执行与装配）及两个 F-04 用例文件。

| 独立命令或检查 | 实测结果 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` 定向，输入为 `tests/unit/platform/port-pool-switch.test.js` 和四个 `tests/integration/closing29/1098-f04-*.test.mjs` | 19 tests / 19 pass / 0 fail / 0 skipped，exit 0 |
| 同命令扩大定向，165 文件 | 446 tests / 445 pass / 0 fail / 1 skipped，169241.9843 ms，exit 0 |
| `node --test --test-concurrency=1 --test-reporter=tap` 全量 | 2915 tests / 2914 pass / 0 fail / 1 skipped，884800.9456 ms，exit 0 |
| 单文件体积，检查 `src/`、`tests/` 的 12 种钩子后缀 | 1503 件，`CODE_COUNT=0`，最大 19926 B（`tests/integration/waterfall/view.test.js`），`port-pool.js` 19517 B |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2053`，exit 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，files=102 / G=536 / nonG=572 / old_implementation_payloads=0，exit 0 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B01 artifacts/B02 artifacts/acceptance` | exit 0 |
| `node tools/check-dispatch.mjs artifacts/closing-29/dispatch-review-r8.md` | `OK (11 lines)`，exit 0 |

扩大定向涵盖 `tests/integration/{closing29,cover,download}`、`tests/unit/{cover,download,platform,arbitration}` 的 `.test.js` 与 `.test.mjs`，另加 `tests/integration/platform/` 下 seq 92–94 的 `.test.mjs` 和 `tests/integration/preview/95-cooldown-arbitration.test.mjs`。扩大定向和全量的唯一跳过项均为 `tests/unit/platform/port-qualification.test.js:204` 的监听故障夹具，输出说明全部候选口已被外部占用，无法构造该条件。全量结束后复算候选指纹与开审相同，体积、四支校验器、需求包与差异检查再次通过。

## F-04 复核

G-CAND-98 对应 seq 92，要求 429 遵守 GM-196 冷却、退避和禁换口规定（`G_CURRENT_EFFECTIVE_CLEAN.json:597,600`）。GM-196 对应 seq 821，要求保持网络请求限速与节流机制（`GM_F14.json:1`）。本轮以 B02 / 1098 派单核这段限流义务。

**r7 原场景通过。** `tests/integration/closing29/1098-f04-pool-wait-gate.test.mjs:170–192,203–209` 实测封面先失败和正式原图先失败两种时序。先失败项在 6000 ms 已入共享池等待，7000 ms 另一响应把 7911 冷却延至 67000 ms。此时释放 7912 的槽，HTTP 请求数保持 2。推进至 67000 ms 后由 7911 发出后续请求，正式原图完成落盘且文件字节与供应 PNG 一致。池级用例 `1098-f04-cooldown-authority.test.mjs:97–130` 验证了无需新请求的到期唤醒。以 `node:module` 的 `registerHooks` 在内存中单独移除 `port-pool.js:256` 的 `if (!gateOpen(w, at)) continue;` 后重跑双时序用例，两条均在 `:183` 报 `3 !== 2`（2 tests / 0 pass / 2 fail，exit 1）。正式原图的红态失败清理另有一次数据库已关闭警告。

**F-04 仍阻断。类别为暂时无合格口导致跨重试丢失原口冷却约束，适用 `REVIEW.md` §1.1、§1.2、§1.5。** 用真实端口池、四个默认下载执行位、SQLite 下载仓储、环回 HTTP 和正式原图落盘复现。钟表由夹具推进，同一账号的两个合格端口占槽和响应均经过生产实现。

| 相对第一条 429 | 独立复现的实际事件 |
| --- | --- |
| 0 ms | 正式原图与封面均通过 7911 出发。正式原图先收到 6 秒的 429，封面仍在途。 |
| 1000–6000 ms | 用户队列内的四个其他原图占满下载执行位，其中三个占用 7912 的图片槽，第四个在池中等槽。到 6000 ms，先失败原图转为 `pending`，其原口 7911 已交给执行器等待派发。 |
| 7000 ms | 封面 429 将 7911 冷却延至 67000 ms。随后 7912 上一张其他原图收到 2 秒 429，释放一个下载执行位。先失败原图以 `gatePort: 7911` 调用 `acquire`，此刻两口均冷却，`hasEligible: false`。传输执行方取消等槽，仓储记为 `download_no_eligible_port`，另排 3000 ms。 |
| 10000 ms | 7912 已恢复。先失败原图再次入池，`gatePort: null`，从 7912 发出真实 HTTP 请求并完成落盘。7911 仍需冷却 57000 ms。 |

- `src/server/platform/port-pool.js:142–147,306–313,363–402` 的 `hasEligible` 在 `acquire` 时考虑候选口自身冷却，两口都暂冷却时返回 `false`。同次调用仍把带原口约束的等待者放入共享池。
- `src/server/download/transfer.js:105–121` 按 `hasEligible === false` 取消等待，抛出的 `download_no_eligible_port` 只有错误码。这次传输前没有新 429 可生成 `retryPort`。
- `src/server/download/runner.js:41–52` 派发时消费并删除 `retryPorts` 中的原口。`:97–100,119–135` 在接到无合格口错误后只取 `err.retryPort`，所以下一次重试成为无原口约束的普通任务。
- `src/server/main.js:117,217–227` 与 `src/server/http/routes.js:150–161` 将同一端口池装配给这两条链；`src/server/download/domain.js:105–133` 使用相同传输、执行器与冷却查询。下载池的四个执行位按默认配置取证。

### 可复现命令

在仓库根目录运行。命令仅在内存改写现有测试夹具，使用原产品模块。测试所需的 SQLite 与落盘文件均沿用夹具的临时目录和清理流程。

```powershell
$OutputEncoding = [Text.UTF8Encoding]::new($false)
@'
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const url = pathToFileURL(resolve('tests/integration/closing29/1098-f04-pool-wait-gate.test.mjs')).href;
const replace = (src, old, next) => {
  if (!src.includes(old)) throw new Error('Fixture anchor missing: ' + old);
  return src.replace(old, next);
};
const hook = registerHooks({ load(target, context, nextLoad) {
  if (target !== url) return nextLoad(target, context);
  let src = readFileSync(new URL(url), 'utf8').replaceAll('\r\n', '\n');
  src = replace(src, '    original: Promise.withResolvers(),', '    original: Promise.withResolvers(),\n    filler1: Promise.withResolvers(),\n    filler2: Promise.withResolvers(),\n    filler3: Promise.withResolvers(),\n    filler4: Promise.withResolvers(),');
  src = replace(src, '  const bothRequested = Promise.withResolvers();', '  const bothRequested = Promise.withResolvers();\n  const fillerRequested = Array.from({ length: 4 }, () => Promise.withResolvers());');
  src = replace(src, '    if (requests.length === 2) bothRequested.resolve();', "    if (requests.length === 2) bothRequested.resolve();\n    if (kind.startsWith('filler')) fillerRequested[Number(kind.at(-1)) - 1].resolve();");
  src = replace(src, 'const originalSettled = [Promise.withResolvers(), Promise.withResolvers()];', 'const originalSettled = Array.from({ length: 7 }, () => Promise.withResolvers());');
  src = replace(src, "      res.writeHead(429, { 'Retry-After': String(seconds) }).end();\n      return;", "      if (seconds !== 0) {\n        res.writeHead(429, { 'Retry-After': String(seconds) }).end();\n        return;\n      }");
  const start = src.indexOf('    release[first].resolve(FIRST_RETRY_MS / 1000);');
  const end = src.indexOf('  } finally {', start);
  if (start < 0 || end <= start) throw new Error('Fixture body missing');
  src = src.slice(0, start) + `    release.original.resolve(6);
    await failures.original;
    assert.equal(timers.original.ms, 6000);
    const firstTimer = timers.original;

    now = START + 1000;
    const fillers = [];
    for (let index = 1; index <= 4; index += 1) {
      const otherWorkId = Number(db.prepare('INSERT INTO work(created_at) VALUES (2)').run().lastInsertRowid);
      fillers.push(repo.createTask({
        artistId, workId: otherWorkId, pageIndex: 0, url: origin + '/filler' + index,
        targetRelPath: 'artist/filler' + index + '.png', stream: 1, ext: 'png', runEpoch: 1, now,
      }));
    }
    worker.wake();
    await Promise.all(fillerRequested.slice(0, 3).map(({ promise }) => promise));
    assert.deepEqual(requests.slice(2).map(({ port }) => port), [7912, 7912, 7912]);

    now = START + 6000;
    firstTimer.fn();
    assert.equal(repo.getTask(task.id).status, 'pending');
    assert.deepEqual(fillers.map(({ id }) => repo.getTask(id).status), Array(4).fill('running'));

    now = START + 7000;
    release.cover.resolve(60);
    await failures.cover;
    assert.equal(pool.cooldownRemaining(7911), 60000);
    const acquire = pool.acquire;
    const admissions = [];
    pool.acquire = (item, options) => {
      const handle = acquire(item, options);
      admissions.push({ at: now - START, gatePort: options.gatePort ?? null,
        hasEligible: handle.hasEligible, position: handle.position() });
      return handle;
    };
    release.filler1.resolve(2);
    await originalSettled[2].promise;
    assert.equal(pool.cooldownRemaining(7912), 2000);
    assert.equal(repo.getTask(task.id).last_error, 'download_no_eligible_port');
    assert.deepEqual(admissions[0], { at: 7000, gatePort: 7911, hasEligible: false, position: null });
    assert.equal(timers.original.ms, 3000);

    now = START + 10000;
    release.filler2.resolve(0);
    await originalSettled[3].promise;
    await fillerRequested[3].promise;
    timers.original.fn();
    await originalSettled[4].promise;
    const deadline = now - START + pool.cooldownRemaining(7911);
    const originalStatus = repo.getTask(task.id).status;
    assert.equal(originalStatus, 'completed');
    assert.deepEqual(fs.readFileSync(path.join(root, 'artist', 'original.png')), png);
    console.log('F04_R8_EXHAUSTION', JSON.stringify({ admissions, requests, deadline, originalStatus }));
    release.filler3.resolve(0);
    release.filler4.resolve(0);
    await originalSettled[6].promise;
    assert.ok(requests.at(-1).at >= deadline, '原图重新入池后仍须遵守 7911 的延长冷却');
` + src.slice(end);
  src = src.slice(0, src.indexOf("test('1098 封面先")) + "test('r8 真实原图重试在全部口暂冷却时保留原口约束', {timeout: 10000}, () => runPoolWaitExtension('original'));\n";
  return { format: 'module', source: src, shortCircuit: true };
}});
await import(url);
hook.deregister();
'@ | node --input-type=module -
exit $LASTEXITCODE
```

实际输出的关键字段如下。断言 `原图重新入池后仍须遵守 7911 的延长冷却` 失败，1 test / 0 pass / 1 fail，exit 1。

```text
admissions[0] = {"at":7000,"gatePort":7911,"hasEligible":false,"position":null}
admissions[1] = {"at":10000,"gatePort":null,"hasEligible":true,"position":null}
requests[last] = {"kind":"original","port":7912,"at":10000}
deadline = 67000
originalStatus = completed
```

另以同一组真实消费者复演，用 `Date.now()` 推进端口池与执行器时钟，按实际墙钟等待后触发夹具回调。第四个其他原图在 6037 ms 由 7911 的到期唤醒授槽。7217 ms 复现 `gatePort: 7911, hasEligible: false`，10597 ms 下一次入池变为 `gatePort: null`，10605 ms 原图由 7912 实际重发并落盘。7911 的截止为 67212 ms。相同断言失败，1 test / 0 pass / 1 fail，exit 1。

## 直接消费方、账目与五项判据

封面取件以 `pool.acquire` 的公开选项传原口，`generator.js:145–174,217–234,255–261` 的在途去重与前台提级继续使用同一等待句柄。`port-pool.js:250–303` 用同一闸门处理授槽和排位，冷却中的重试不会挡住可争用同槽的其他等待者。普通预览和平台 Ajax 仍由 `request-chain.js:7–44` 调用原接口，详情通过 `detail-channel.js:32–33` 传 `onlyPort`。封面 `fetcher.js:39–52,198–213` 也有取消等槽并返回无原口结果的同类路径，本轮以正式下载的实测反例判 F-04。

进程内运行归属导出器，得到 `SNAPSHOT modules=499 seq=294/5 missing=0 state=29`，范围 92、93、94、95、1098。改动文件中只有 `port-pool.js:46` 登记端口池状态，`runner.js:25–26` 是各执行器实例的交接状态。进程内再生 B02 批次表，`REGENERATED_MATCH B02 true`。`fill.json:72–77,402–407` 与 `rule-table.md:21,64` 仍记录 r7 证据，两行的“已实现”缺少对已复现路径的支持。`rem-r8.md` §5 登记了新用例和实现位置。按本轮权限，账目留作复核依据。

1. **功能完整 · FAIL。** seq 92／821 的原口限流义务仍可通过无合格口后的再次入池被绕过。
2. **模块化 · FAIL。** 依赖方向、职责划分、组合、状态登记及体积在本轮增量范围内通过。执行器与传输之间的重试契约在无合格口结果上丢失原口，池内无法约束下一次授槽。
3. **禁止补丁套补丁 · FAIL。** `port-pool.js:112–121` 是冷却截止值唯一写点，`settleGrant` 统一解析头。反例中下一轮重试可走无原口约束的普通授槽路径，绕开这条权威冷却规则。
4. **禁止给不存在的东西加判定、校验 · FAIL。** `gatePort` 有封面与下载两个生产读点。`port-pool.js:357–360` 新增的 `s == null` 兜底在该契约内不可达（`REVIEW.md` §1.4）。两个生产入口都只从 `makeGrant` 的端口生成重试原口（`fetcher.js:63–72`、`transfer.js:132–138`）。`makeGrant` 的状态对象来自 `arbitrate` 对 `ports` 的读取（`port-pool.js:210–220,253–271`），端口状态仅由 `:51–70` 创建并保留，掉资格由 `:73–86` 原位更新。
5. **必须留下良好的修改空间 · PASS。** 日期头与秒数的解析、冷却截止值、到期唤醒各有唯一落点，消费者沿公开接口传原口。执行器映射中只交接端口号。

## 结论

两种原有入池等待回归与全部门禁通过。正式原图仍会在所有端口暂时冷却后丢失原口约束，在 7911 的延长冷却期内从 7912 重发。F-04 保持阻断。

CLOSING29_AUDIT_R8: FAIL

