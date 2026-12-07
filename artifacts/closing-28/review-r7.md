SECOND_REVIEW_INCREMENTAL: PASS/0

# CLOSING-28 独立二审 r7

B02 · seq 1098。基线为 `artifacts/closing-28/review-r6.md`。本轮核查 R6-01、`rem-r8.md`、候选差异及直接消费方，并独立运行门禁。

## 候选与差异

`HEAD=92214ece13802eb25fad7ebfe6f5383300ab1670`。沿用 r6 的清单口径，取 `src/`、`tests/` 相对 HEAD 的改动及新增文件，按路径排序，将每行的「文件 SHA-256 空格 路径」用 LF 连接并计算 SHA-256。候选 20 件，指纹 `3b8d3a4a1c8b38ffc442d5135b1788de6f4586bf2d59839cb358e3b928655642`。在内存还原下列两处产品差异、从清单去掉新增用例后，19 件清单命中 r6 指纹 `9d926215a1b2bf16a806221bf4e58633183d36ae139d4932707d7fa9e6f442ce`。

| 文件 | r6 → r7 SHA-256 前缀 | 本轮差异 |
| --- | --- | --- |
| `src/server/identity/binding.js` | `fbecbc1bc640` → `78cb16a90e98` | `:177–196` 统一回链合并身份。按工作来源、作品 ID、目标 URL 区分本地回链，其他证据沿用种类和 URL。 |
| `src/server/identity/startup-discovery.js` | `2668632a1c90` → `80827a7626ff` | `:24–33` 将本轮已核实证据放在历史证据前交给同一合并函数，移除私有的重复身份键。 |
| `tests/integration/identity/1098-c28-shared-target-backlinks.test.mjs` | 新增 `a664756eb46f` | `:8–70` 通过启动发现、SQLite 绑定写入和仓储读回断言 R6-01。 |

## R6-01 与直接消费方

**R6-01 已闭合。** Node `v24.21.0` 下使用临时 SQLite 和环回 HTTP。第一轮 Y/72→P/61 留下一条待审证据。第二轮新增 Y/71→P/61 和 Y/73→P/62，P/610 自动绑定。新用例 `:42–57` 断言 `account.binding_evidence` 和仓储读回一致，已核实证据恰为 Y/71→P/61、Y/72→P/61、Y/73→P/62 三条，旧 `local_work_candidate` 为零条。`:61–69` 断言画师确认、纳入抓取集合并产生一条 `full_history` 任务。

独立红态同时还原 r6 的两个产品模块，并以各自的完整 SHA-256 及 r6 清单 SHA-256 核验。新用例在 `:52` 失败（`tests=1 pass=0 fail=1`，退出 1），实际只有 Y/71、Y/73 的 `local_work_author`，缺 Y/72。当前候选运行 R6-01、R5-01、C28-10 共三例全部通过（`tests=3 pass=3 fail=0 skipped=0`，退出 0）。C28-10 证明主页建联时，未在本轮核实的历史回链仍保留候选等级。

直接调用点为 `startup-discovery.js:28,61` 与 `binding.js:205`。`:61` 合并本地作品线索和画师记录链接，`:205` 合并已有待审记录与新观察。两处均能接收带 `workId` 的本地回链。合并结果经 `startup-discovery.js:102–104` → `binding.js:213–220,101–104,162–173` → `repository.js:173–183` 入库，`repository.js:23–24,196–197` 读回，`conflicts.js:13–19` 直接投影证据数组。

独立跨站探针使用 `tests/integration/identity/_startup-source-discovery-fixture.mjs`。第一轮 Y/81→P/61。第二轮加 D/81→P/61，同一 P/610 待审行保存 D/81、Y/81 两条 `local_work_candidate`，P 仍未绑定。第三轮加 Y/82→P/62，绑定数组恰含 D/81、Y/81、Y/82 三条 `local_work_author`，与 SQLite 原列一致。该轮 Pixiv 实际请求恰为 `['/ajax/illust/61','/ajax/illust/62']`，任务为 `['full_history']`。探针 `tests=1 pass=1 fail=0`，退出 0。相同编号和目标 URL 下，来源仍区分作品，目标 URL 共用仍只算一个独立仲裁样本（`cross-source-evidence.js:97–119`）。

**文档偏差。** `rem-r8.md:41–44` 把函数定义计入调用点，并漏计另两处调用中的本地作品回链，见上面的实际调用链和待审复跑。`rem-r8.md:58` 将新用例 `:59–60` 写成请求次数断言，该处实际检查去重后的请求集合。独立跨站探针对请求原始数组核实了每个目标恰请求一次。

### 红态复现

从仓库根目录执行。两段 r6 源码取自 `review-r6.err.log:1485–1495,2185–2195`，只在本次 Node 进程加载。

```powershell
@'
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
const log = readFileSync('artifacts/closing-28/review-r6.err.log', 'utf8').split(/\r?\n/);
const old = new Map();
for (const [file, first, count, logLine, expected] of [
  ['startup-discovery.js', 24, 10, 1485, '2668632a1c90501fd8a72d4afbf946bbf0e7d579ef4f7330e052e0afebdc0d4c'],
  ['binding.js', 177, 20, 2185, 'fbecbc1bc640d939cfeb18c549169708dc687139839844f6c8d5fed663325889'],
]) {
  const url = new URL('./src/server/identity/' + file, import.meta.url);
  const priorBlock = log.slice(logLine - 1, logLine + 10).map((line) => line.replace(/^\d+:/, ''));
  const prior = readFileSync(url, 'utf8').split('\n').toSpliced(first - 1, count, ...priorBlock).join('\n');
  assert.equal(createHash('sha256').update(prior).digest('hex'), expected);
  old.set(url.href, prior);
}
registerHooks({ load(url, context, nextLoad) {
  const loaded = nextLoad(url, context);
  return old.has(url) ? { ...loaded, source: old.get(url) } : loaded;
} });
await import('./tests/integration/identity/1098-c28-shared-target-backlinks.test.mjs');
'@ | node --input-type=module --test-reporter=tap
```

## 最高要求五项

1. **功能完整。** R6-01 的持久化断言独立红绿复现，R5-01 及 C28-10 均绿。原件 `GM_F01.json:1` 的 GM-003（强证据可自动关联）和 GM-073（身份未确认时留待识别）由绑定和抓取用例核验。`S_CURRENT.json:1` 的 S08-3/Pixiv 对应 seq 1098，既有平台登录回归通过，其中 `1098-account-port-binding.test.mjs:102` 核验浏览器入口和会话验证，`839-local-credential-key.test.mjs:97` 核验重启后恢复并重验登录。
2. **模块化。** `binding.js` 本轮改动归于绑定与候选的证据归并，`startup-discovery.js` 私有转换归于本轮启动发现仲裁。移去相应问题，两块新增或变动输出随之失去用途。读取了三个真实调用点与绑定出料的直接消费方。通过已有导出和仓储接口协作，新增逻辑无深引用、继承、模块级可变状态或新公开面，领域用例独立于 UI。内存生成 `export-contract` 快照显示 `modules=486 seq=274/1 missing=0 state=28`，与前轮快照比较，模块导出、import 目标、状态登记一致，seq 1098 用例文件由 29 增至 30。变动文件分别为 17,071 B、16,710 B、3,189 B。
3. **禁止补丁套补丁。** 回链证据在既有 `mergeEvidence` 中归并，确认后仍经 `autoAssociate → writeBinding → repository.addAccount` 进入同一绑定事务。
4. **禁止给不存在的东西加判定、校验。** 本地回链携 `workId`（`startup-discovery.js:52`），主页、跨站链接和目录标签证据走已有语义（`startup-discovery.js:210–219`、`input-resolve.js:48–53`）。`evidenceIdentity` 是三个既有生产调用点共用的私有纯函数的一部分。
5. **必须留下良好的修改空间。** `binding.js:179–182` 定义回链身份，`startup-discovery.js:27–33` 表达本轮已核实证据的先后次序。回链身份调整只需改合并一处，证据结构和读写契约沿用现有字段。

## 独立门禁

| 门禁 | 独立实测 |
| --- | --- |
| r6 同口径定向串行测试 | `tests=340 pass=340 fail=0 cancelled=0 skipped=0 duration_ms=143348.6474`，退出 0。C28-01/02、C28-07 至 C28-10、R5-01 和 R6-01 均通过。 |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests=2809 pass=2808 fail=0 cancelled=0 skipped=1 duration_ms=795975.1635`，退出 0。`tests/unit/platform/port-qualification.test.js:204–209` 的 r5 B1 监听失败用例因候选端口已占用跳过，与 r6 相同。 |
| 体积检查 | `CODE_TOTAL=1442 CODE_COUNT=0`。最大 `tests/integration/waterfall/view.test.js`，19,926 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，75 行，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true`，退出 0。 |
| `git diff --check -- src tests` | 退出 0。 |
| `node tools/check-dispatch.mjs artifacts/closing-28/dispatch-review-r7.md` | `OK`（11 行），退出 0。 |

定向命令与 r6 的覆盖范围一致。

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' 'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs 'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' 'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*' 'tests/unit/b12/946-*.test.mjs' 'tests/unit/b12/832-*.test.mjs'
```

## 结论

R6-01 闭合，本轮差异及直接消费方无阻断回归，最高要求五项均通过。定向与全量门禁、体积检查、四支校验器、需求包核查通过。门禁结束后复算候选指纹和 HEAD，与审核开始时一致。

CLOSING28_AUDIT_R7: PASS
