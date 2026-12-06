# CLOSING-25 独立二审 r3

B02，seq 1098。按 `review-r2.md` 核查 F-04、`rem-r2.md` 对应改动及直接消费方。跨站发现的义务见 `dispatch-exec.md:21–29` 与 R-10 补充 `artifacts/B12/rulings.md:238–278`。`ledger/BATCH_PLAN.csv:1099` 登记的 Pixiv 登录义务纳入回归。派单机检 `node tools/check-dispatch.mjs artifacts/closing-25/dispatch-review-r3.md` 退出 0，11 行匹配。

## 候选与增量

HEAD `8747cd0988f2f21da26a1eb73dd2c36ff7c968d5`。按 r2 的 PowerShell 路径排序，将 19 个变更或未跟踪的 `src/`、`tests/` 文件写成 `SHA-256`、两个空格、相对路径，以 LF 连接并对 UTF-8 字节计算 SHA-256。用 r2 执行日志留存的逐文件哈希重算，得到与 `review-r2.md` 一致的 `9fca55e477a52bc9199c521f7b79003f6070e4e48d57e57eb2b7a6091b46c0a7`。r3 实测 `2507a974f05909647feee878ac30a511a8c696f392c766ede50421f3cc88dc7d`。相对 r2，16 个文件哈希一致，以下 3 个文件变化。在内存撤回表列改动后，三个文件的哈希均与 r2 逐文件记录一致。

| 文件与行号 | 增量与消费 |
| --- | --- |
| `src/server/wiring/startup-identity.js:100–107` | 跟随跳转后由 `platform/failure.js:49–62` 分类，报告 `ok: outcome === 'ok'` 并保留既有 `retry`。 |
| `src/server/identity/cross-source-evidence.js:5–14` | 短链仅在终点成功且为同 PID 的 Pixiv 作品时返回待查 PID。`pixivBacklinks` 和 `yandeBacklinks` 共同消费该判定。 |
| `tests/integration/identity/1098-cross-source-discovery.test.mjs:203–232` | 真实回环 302→404，断言 P 无绑定、无候选、零作品 API 请求，并断言手动识别的 `uncertain` 结果。 |

## F-04 已闭合

独立复跑 `review-r2.md` 的原始回环探针，1 项通过，退出 0。Y 71、D 81 分别回链 `/i/61`、`/i/62`，终点为同 PID 的 `/artworks/61`、`/artworks/62`，HTTP 均为 404。Pixiv 作品 API 夹具仍可返回 UID 610。实际 `works=[]`、`bound=[]`，手动识别为 `{"outcome":"uncertain","candidates":[]}`。第三次 404 是手动识别单独发出的请求。新增项目用例另行断言 P 候选为空，并在手动路径访问作品 API 时主动报错。

```text
responses=[[404,"/artworks/62"],[404,"/artworks/61"],[404,"/artworks/61"]]
works=[] bound=[] manual={"outcome":"uncertain","candidates":[]}
```

独立红态用 Node `registerHooks` 仅在内存中移除 `cross-source-evidence.js:13` 的 `ok &&`，复跑新增用例。实测 1 项失败，子进程退出 1，`:225:10` 的实际绑定为 `[['P','610','auto']]`，期望 `[]`。当前候选的 F-04 三个用例全过，覆盖同 PID 成功、异 PID 拒绝及同 PID 404 拒绝。

另跑两组混合终点回环探针，2 项通过，退出 0。PID 61 返回 200、PID 62 返回 404 时，仅请求 `/ajax/illust/61`，候选保留 UID 610，绑定与重试均为零。将 PID 62 改为首轮 503、下一轮 200，实测先以 `30000` ms 调用等待端口，此时绑定为空且候选为 610。恢复后才查询 `/ajax/illust/62`，并自动绑定 610。对应取证与重试落点是 `cross-source-evidence.js:24–34`、`startup-identity.js:36–46` 与 `startup-discovery.js:172–182`。

直接消费方 `yandeBacklinks` 在来源检索和候选复核时都调用同一函数，见 `cross-source-evidence.js:64–91`。另以真实回环 HTTP、临时 SQLite 和两件本地 P 作品复核四种情形，4 项通过，退出 0。下表中 P 610 由两件本地作品的直接证据绑定。

| 短链终点与独立证据 | 反查次数 | 按 Y 作品 ID 取数次数 | 实际绑定 |
| --- | ---: | ---: | --- |
| 200，同 PID | 0 | 2 | P 610、Y 710 自动绑定 |
| 200，异 PID | 2 | 0 | P 610 自动绑定 |
| 404，反查为空 | 2 | 0 | P 610 自动绑定 |
| 404，另有两条经内容指纹核对的反查结果 | 2 | 2 | P 610、Y 710 自动绑定，Y 证据来自同图核对 |

## 最高要求五项

1. **功能完整**。F-04 的端到端负例具备独立红绿证据。正例和两个方向的直接消费方均已验证。F-01 至 F-03 沿用 r2 的关闭结论，相关定向用例本轮也通过。
2. **模块化**。`main.js:427` 调用组合根公开函数，组合根注入 `readPixivLink`。身份域通过公开解析接口和注入函数消费结果。生产导出两项 `pixivBacklinks`、`yandeBacklinks` 仅由 `startup-discovery.js:4` 消费，移除启动期间的跨站取证时两项一起失效。组合根的公开输出服务于启动身份发现。本轮未增 `extends`、深引用或模块级可变状态。`ok` 是一次请求的返回字段，尺寸见门禁。
3. **禁止补丁套补丁**。整改复用现有 HTTP 结果分类和短链核实函数，两个方向都经同一判定。手动识别的既有终点分支在 `input-resolve.js:77–90`，该文件相对 r2 哈希一致，404 可观察结果一致。
4. **禁止给不存在的东西加判定、校验**。同 PID 的 404 确实能到达核实入口，红态证明成功条件具有实际作用。新字段由 `cross-source-evidence.js:10–13` 消费，零读者校验通过。
5. **必须留下良好的修改空间**。HTTP 分类在组合根取一次，短链终点可用性和 PID 一致性在两个方向共用的函数判定，绑定仲裁继续消费证据批次。测试对分支结果、作品请求和真实绑定分别断言。

在内存中独立再生 `tools/export-contract.mjs --seqs 1098` 的结果为 `modules=483 seq=274/1 missing=0 state=28`，1098 索引包含 23 个文件与本轮跨站用例。再生 SHA-256 为 `920bb53bfd750b4f97f84e70c46a2136bbbf9224c680c47daca51aa0a1d7d441`。盘上 `contract-snapshot.json` SHA-256 仍为 `b3e51fd3b0942453d3b8d79a94b4c83eebed33a8cd0a1ebab9dd865229915640`，沿用 r2 的观察，审核采用当前内存快照。

## 门禁

| 命令或检查 | 独立实测 |
| --- | --- |
| `node --test --test-concurrency=1`，全量 | 2,755 tests / 2,754 pass / 0 fail / 1 skipped，退出 0，`duration_ms=555348.8228`。跳过项为 `tests/unit/platform/port-qualification.test.js:204–209` 的既有环境守卫，测试输出显示候选端口均占用。 |
| `node --test --test-concurrency=1`，启动发现及联动八文件 | 62 tests / 62 pass / 0 fail / 0 skipped，退出 0。 |
| 同命令，831、835、940 四个直接消费方文件 | 22 tests / 22 pass / 0 fail / 0 skipped，退出 0。 |
| 同命令，r2 登录与凭据四文件 | 17 tests / 17 pass / 0 fail / 0 skipped，退出 0。 |
| 钩子代码后缀，递归扫描 `src/`、`tests/` | 1,432 文件，`CODE_COUNT=0`。最大 `tests/integration/waterfall/view.test.js` 19,926 B，`src/server/main.js` 19,921 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，75 行，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1966`，`ZERO_READER 0`，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G、`zip_compared: true`，退出 0。 |

## 复跑命令

在仓库根目录运行。r2 原始探针沿用 `review-r2.md`「复跑命令」节中 `r2 F-04 rejects 404 short-link destinations` 的完整命令。

```powershell
node --test --test-concurrency=1 tests/integration/identity/1098-cross-source-discovery.test.mjs tests/integration/identity/1098-startup-independent-platforms.test.mjs tests/integration/identity/1098-startup-source-discovery.test.mjs tests/integration/identity/1098-startup-artist-lifetime.test.mjs tests/integration/crawl/1098-catalog-start.test.mjs tests/integration/platform/danbooru-fetch-post.test.mjs tests/unit/misc-search/522-source-order.test.js tests/unit/platform/egress-whitelist.test.js
node --test --test-concurrency=1 tests/integration/b12/831-short-link-endpoint-trust.test.mjs tests/integration/b12/835-short-link-work.test.mjs tests/integration/b12/835-homepage-work-endpoint.test.mjs tests/integration/b12/940-y-d-backlink-merges-p-work.test.mjs
node --test --test-concurrency=1 tests/integration/platform/1098-account-port-binding.test.mjs tests/integration/platform/262-port-accounts.test.mjs tests/integration/platform/1098-danbooru-cookie-import.test.mjs tests/integration/platform/839-local-credential-key.test.mjs
```

红态复现使用内存加载钩子。

```powershell
@'
import { spawnSync } from 'node:child_process';
const hook = `
import { registerHooks } from 'node:module';
registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    if (!url.endsWith('/src/server/identity/cross-source-evidence.js')) return result;
    const source = Buffer.from(result.source).toString('utf8');
    const guard = "const matches = ok && work?.source === 'P'";
    if (!source.includes(guard)) throw Error('Missing r3 success guard');
    return { ...result, source: source.replace(guard, "const matches = work?.source === 'P'") };
  }
});`;
const { status } = spawnSync(process.execPath, [
  '--import=data:text/javascript,' + encodeURIComponent(hook),
  '--test', '--test-concurrency=1', '--test-name-pattern=F-04 Pixiv short backlinks whose final page',
  'tests/integration/identity/1098-cross-source-discovery.test.mjs',
], { stdio: 'inherit' });
console.log('RED_CHILD_EXIT=' + status);
'@ | node --input-type=module
```

## 结论

F-04 已关闭。增量及直接消费方未发现阻断项，五项判据与门禁通过。全量结束后复核 HEAD、19 个候选文件及 r3 指纹，与取证开始时一致。功能探针使用回环服务与临时库。

CLOSING25_AUDIT_R3: PASS
