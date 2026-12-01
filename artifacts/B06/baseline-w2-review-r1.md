FULL_REVIEW: PASS

# B06 W2 下载测试等待独立审核 r1

- 范围：seq 720、721、共用等待夹具及直接消费方。
- 派单候选：FILE=1222 BYTES=87043 SHA=2bd13b9cd03f48ce1d2f653e80f9e90ef1099ddb8b4951372ba246afacdbafe8。
- 结论：0 FAIL / 1 WARNING。两份用例各独立执行三次，共 12 pass / 0 fail。下载域串行回归 208 pass / 0 fail。

## 1. 候选与规则依据

按 REVIEW.md §1–4 核对两份 W2 执行报告、两份改动用例、共享等待和直接调用边。两份执行报告说明各自的命令因 uv_spawn 未执行，以下独立复跑提供运行证据。

```text
> node D:/tmp/b05-fp.cjs
FILE=1222 BYTES=87043
SHA=2bd13b9cd03f48ce1d2f653e80f9e90ef1099ddb8b4951372ba246afacdbafe8
> node tools/check-dispatch.mjs --strict artifacts/review-dispatch/project-baseline-w2-r1.md
PASS artifacts/review-dispatch/project-baseline-w2-r1.md five-lines=11
PASS artifacts/review-dispatch/project-baseline-w2-r1.md scope BATCH=B06 SEQ=720,721 MUTATE=1 条
PASS artifacts/review-dispatch/project-baseline-w2-r1.md method-words=0
```

以完整 SHA-256 比较 W1 留存的候选副本 `D:/tmp/b10-w1-r1-fxv8n0z8/candidate` 与当前 `src/`、`tests/`。结果如下。两份现有下载夹具和生产代码均与 W1 候选字节一致。

```text
ADDED tests/_download-task-wait.mjs
MODIFIED tests/integration/download/721-keyless-version-local-complete.test.js
test( prior=1 current=1 same=true
assert. prior=11 current=11 same=true
MODIFIED tests/unit/download/720-obtained-size-admission.test.js
test( prior=3 current=3 same=true
assert. prior=11 current=11 same=true
FILE_BEFORE=1221 FILE_CURRENT=1222
```

`ledger/BATCH_PLAN.csv:721`、`:722` 分别指向 `02_现行规则原件_已修正/GM_F08.json:1` 的 GM-089、GM-141。原文如下。

- **720 / GM-089**　正式下载完成后，实际取得的图片尺寸须满足1700+770的准入标准，错误规格按任务机制重试。
- **721 / GM-141**　本地已有真实完整原始文件时跳过正式重复下载。

## 2. W1 基线、断言与运行路径

W1 报告 `artifacts/B10/review/project-baseline-w1-r1.md:39` 及其原始 TAP 已对照。原样单跑时，720 的三个用例均在断言处读到 `running`；721 在读第二版落盘记录时抛 `undefined.versionId`。两个进程退出码均为 1，且都出现清理关库后的 `database is not open`。W1 保留原 500/800 次 `setImmediate` 探针，并在预算用尽后按真实状态等待。三轮共 12 pass / 0 fail。720 的 12 个等待点原预算均用尽；721 三轮第二版均在第 800 次尚未完成。以 W1 `w2-721-bounded-1.tap:6` 为例，第二版在 58 ms 耗尽预算，准入在 76 ms 返回，真实完成在 86 ms 被观察到。W1 串行全量中 721 也有通过，符合该失败随时序变化。

**根因。** 请求入队并唤醒 worker 后，`src/server/download/worker.js:22` 等待 `size-admission.js:24` 的真实验图。`src/server/image/format.js:349` 先等 Sharp metadata，再在完整探测分支等 stats。`setImmediate` 轮数衡量事件循环空转，不衡量线程池解码进度。原测试用完预算便读取结果，未保证等待谓词为真，接着触发 `tests/unit/download/_fixture.js:124` 或 `tests/integration/download/_fixture.js:124` 关闭临时数据库。W2 直接以 10 ms 轮询任务行和 10 s 时间预算替代原循环，未到目标即抛错。

| seq | 原断言保留情况 | 实际运行路径 |
| --- | --- | --- |
| 720 | `tests/unit/download/720-obtained-size-admission.test.js:17` 的 1699×770 检查失败、尝试次数 1、无正式文件、排队 1 项及重试后文件长度。由 `:43` 核 1700×769 失败且无文件，`:57` 核 1700×770 完成及逐字节一致。四处等待目标为 failed / completed / failed / completed，断言名、参数及顺序保留。 | 用例注入生成的 PNG 和生产 `assertOriginalAdmission`。准入按实得像素判宽高，错误沿 `runner.js:99` 进入 `repository.js:129` 持久化失败并递增次数，同一执行段将重试任务交给调度。用例只用 `f.schedule.flush()` 驱动已排队回调，生产 `runner.js:105` 和仓储负责同任务重入队、取件、重验与完成。达标路径从 `runner.js:94` 写盘后才提交完成。 |
| 721 | `tests/integration/download/721-keyless-version-local-complete.test.js:60` 覆盖首版完成与首版归属，`:70` 覆盖换版建单及 local_complete 反断言，`:82` 查新版归属和旧字节，`:100` 查卡片路径、下载状态与预览投影返回的新版字节。仅传入可控字节和卡片定位，两个状态等待都锁定各自的新建任务号。 | `download/service.js:86` 在无内容键、有版本号时按同一版本行及实际文件查本地完成，`:179` 决定是否短路。`runner.js:94` 写盘和标记完成，`:97` 同步登记 `worker.js:53` 的文件归属，期间没有 await；定时轮询读到 completed 后仍由用例独立检查版本行和文件事实。`waterfall/repository.js:124` 提供预览投影。同 seq 的正例和索引缺盘反例由 `tests/unit/download/721-real-original-skip.test.js:15` 和 `:29` 承载，并在下载域回归执行。 |

## 3. 独立复跑原始输出

Node v24.21.0。每次单独启动 Node 测试进程。SQLite 和图库由两个用例自建临时目录并在清理钩子中移除。

### 第 1 轮 · 720-obtained-size-admission.test.js

```text
> node --test --test-reporter=tap tests/unit/download/720-obtained-size-admission.test.js
TAP version 13
# Subtest: 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成
ok 1 - 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成
  ---
  duration_ms: 229.0409
  type: 'test'
  ...
# Subtest: 720 高度不足 770 视为错误规格：不落盘
ok 2 - 720 高度不足 770 视为错误规格：不落盘
  ---
  duration_ms: 156.4466
  type: 'test'
  ...
# Subtest: 720 宽高同时达到 1700x770 才完成并原字节落盘
ok 3 - 720 宽高同时达到 1700x770 才完成并原字节落盘
  ---
  duration_ms: 173.0695
  type: 'test'
  ...
1..3
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 791.9596
exit=0
```

### 第 1 轮 · 721-keyless-version-local-complete.test.js

```text
> node --test --test-reporter=tap tests/integration/download/721-keyless-version-local-complete.test.js
TAP version 13
# Subtest: 721 无内容键换版：旧版在盘不得触发 local_complete，新版本落盘归新版本行
ok 1 - 721 无内容键换版：旧版在盘不得触发 local_complete，新版本落盘归新版本行
  ---
  duration_ms: 333.4882
  type: 'test'
  ...
1..1
# tests 1
# suites 0
# pass 1
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 970.4223
exit=0
```

### 第 2 轮 · 720-obtained-size-admission.test.js

```text
> node --test --test-reporter=tap tests/unit/download/720-obtained-size-admission.test.js
TAP version 13
# Subtest: 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成
ok 1 - 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成
  ---
  duration_ms: 266.5697
  type: 'test'
  ...
# Subtest: 720 高度不足 770 视为错误规格：不落盘
ok 2 - 720 高度不足 770 视为错误规格：不落盘
  ---
  duration_ms: 169.2388
  type: 'test'
  ...
# Subtest: 720 宽高同时达到 1700x770 才完成并原字节落盘
ok 3 - 720 宽高同时达到 1700x770 才完成并原字节落盘
  ---
  duration_ms: 170.1349
  type: 'test'
  ...
1..3
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 876.5358
exit=0
```

### 第 2 轮 · 721-keyless-version-local-complete.test.js

```text
> node --test --test-reporter=tap tests/integration/download/721-keyless-version-local-complete.test.js
TAP version 13
# Subtest: 721 无内容键换版：旧版在盘不得触发 local_complete，新版本落盘归新版本行
ok 1 - 721 无内容键换版：旧版在盘不得触发 local_complete，新版本落盘归新版本行
  ---
  duration_ms: 287.5621
  type: 'test'
  ...
1..1
# tests 1
# suites 0
# pass 1
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 796.1818
exit=0
```

### 第 3 轮 · 720-obtained-size-admission.test.js

```text
> node --test --test-reporter=tap tests/unit/download/720-obtained-size-admission.test.js
TAP version 13
# Subtest: 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成
ok 1 - 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成
  ---
  duration_ms: 243.437
  type: 'test'
  ...
# Subtest: 720 高度不足 770 视为错误规格：不落盘
ok 2 - 720 高度不足 770 视为错误规格：不落盘
  ---
  duration_ms: 156.4048
  type: 'test'
  ...
# Subtest: 720 宽高同时达到 1700x770 才完成并原字节落盘
ok 3 - 720 宽高同时达到 1700x770 才完成并原字节落盘
  ---
  duration_ms: 151.3812
  type: 'test'
  ...
1..3
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 813.1905
exit=0
```

### 第 3 轮 · 721-keyless-version-local-complete.test.js

```text
> node --test --test-reporter=tap tests/integration/download/721-keyless-version-local-complete.test.js
TAP version 13
# Subtest: 721 无内容键换版：旧版在盘不得触发 local_complete，新版本落盘归新版本行
ok 1 - 721 无内容键换版：旧版在盘不得触发 local_complete，新版本落盘归新版本行
  ---
  duration_ms: 313.8282
  type: 'test'
  ...
1..1
# tests 1
# suites 0
# pass 1
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 798.8923
exit=0
```

### 下载域串行回归

```text
> node --test --test-concurrency=1 --test-reporter=tap "tests/unit/download/**/*.test.js" "tests/integration/download/**/*.test.js"
ok 47 - 721 无内容键换版：旧版在盘不得触发 local_complete，新版本落盘归新版本行
ok 157 - 720 验证读取故障进入失败终态并清理，不终止进程，重试后成功
ok 158 - 720 宽度不足 1700 视为错误规格：不落盘并走任务重试，换达标字节后完成
ok 159 - 720 高度不足 770 视为错误规格：不落盘
ok 160 - 720 宽高同时达到 1700x770 才完成并原字节落盘
ok 161 - 720 流式尺寸拒绝：清临时文件、释放执行槽、按既有语义重试
ok 162 - 721/726/735 最新版与首扫归版是两个问题：最新只答当前行，归版只答字节属于哪行
ok 163 - 721 目标路径已有真实原始文件（未登记索引）时跳过建任务
ok 164 - 721 只有索引记录而磁盘文件缺失时不算真实完整，仍建任务重下
# tests 208
# pass 208
# fail 0
# cancelled 0
# skipped 0
# duration_ms 47097.5276
exit=0
```

### 等待函数超时反例

用注入的只读仓储固定返回 failed，独立核对超时拒绝。此探针只验证等待函数。生产状态转换和重试由前述用例实测。

```powershell
@'
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { reach } from './tests/_download-task-wait.mjs';
const startedAt = performance.now();
const repo = {
  getTask(id) {
    assert.equal(id, 720);
    return { status: 'failed', attempts: 1, last_error: 'download_size_rejected_1699x770' };
  },
};
await assert.rejects(reach(repo, 720, 'completed'), (error) => {
  assert.equal(error.code, 'ERR_ASSERTION');
  assert.equal(error.actual, 'failed');
  assert.equal(error.expected, 'completed');
  assert.match(error.message, /任务 720 等待 \d+ms 未到 completed：status=failed attempts=1 last_error=download_size_rejected_1699x770/);
  console.log(error.message.split('\n')[0]);
  return true;
});
assert.ok(performance.now() - startedAt >= 9900);
console.log('TIMEOUT_ASSERTION=PASS');
'@ | node --input-type=module -
Write-Output "exit=$LASTEXITCODE"
```

```text
任务 720 等待 10008ms 未到 completed：status=failed attempts=1 last_error=download_size_rejected_1699x770
TIMEOUT_ASSERTION=PASS
exit=0
```

## 4. 问题与影响边

- **0 FAIL。** W1 的过早读取和关库尾报在候选六次独立运行中均未出现。`tests/unit/download/720-obtained-size-admission.test.js:8` 和 `tests/integration/download/721-keyless-version-local-complete.test.js:9` 是新等待函数的全部调用方。两者都注入真实下载仓储。函数经 `src/server/download/repository.js:82` 的公开 `getTask(id)` 读取任务行，状态和诊断都来自该接口。
- `reach` 的唯一职责是等待指定任务状态。两处调用需要的结果和超时诊断都依赖这一职责。运行链由下载仓储和 worker 处理任务，再把文件归属交给瀑布流卡片和预览投影。`src/server/http/routes.js:91` 和 `src/server/wiring/cover-domain.js:21` 均使用 `previewFacts`。本轮测试使用该投影核对实际字节。
- **WARNING W2-O01（相邻用例的固定轮数等待）。** `tests/unit/download/720-file-read-error-retry.test.js:13`、`tests/unit/download/720-reject-release-retry.test.js:13` 和 `tests/integration/download/728-keyless-version-queue.test.js:14` 仍用本地固定轮数等待，三份均在本轮下载域回归中通过。仓内没有找到可直接复用的同职责导出。`tests/integration/restore/_fixture.js:24` 同样按轮数等待，`tests/integration/lifecycle/_exit-fixture.mjs:127` 是专用 4 s 谓词等待，两者均缺任务行诊断。按 REVIEW.md §2 记观察。

## 5. 五项判据

| 判据 | W2 r1 结论 |
| --- | --- |
| 1 功能完整 | PASS。seq 720 的三个用例覆盖两个下界反例、达标字节及真实失败重试。seq 721 用例涵盖两版各自完成、旧版不误短路、版本文件归属、旧字节及预览当前版，既有本地跳过和有索引无文件反例同跑。原 4 项用例及断言保留，三轮合计 12 pass，下载域 208 pass，失败均为 0。 |
| 2 模块化 | PASS。两个消费者依赖辅助函数签名，辅助函数依赖 getTask 的任务行契约。等待和诊断共属一责，状态限于单次函数调用。无继承与模块级可变状态。三个改动文件体积依次为 741、2781、4419 B，代码后缀超限数 0。 |
| 3 禁止补丁套补丁 | PASS。两份旧等待直接替换为一份实现。准入尺寸、下载任务状态、重试和文件归属继续由原路径处理。 |
| 4 禁止给不存在的东西加判定、校验 | PASS。共享函数的单一导出有两个直接消费方，六个调用点都绑定真实已创建任务。超时断言对应已复现的过早读，原业务状态断言原样保留。 |
| 5 必须留下良好的修改空间 | PASS。轮询间隔、等待预算和诊断各在一处。两份用例各自定义目标状态和业务断言。 |

配套校验在本工作区执行。以下保留实际结果行。

```text
> python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip
{"status": "PASS_PACKAGE_CHECKS_ONLY", "files": 102, "G": 536, "nonG": 572, "do_not_reask": 123, "byte_preserved_entries": 38, "module_G_coverage": 536, "business_code_files": 1, "utility_scripts": 1, "old_implementation_payloads": 0, "source_archive_compared": false, "zip_compared": true, "functional_tests_executed": false}
> node tools/verify-batch-plan.mjs
PASS V1–V7
> node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
> node tools/verify-batch-table.mjs B06
统计：已实现 74 / 未实现 1 / 待依赖 1
PASS BATCH-TABLE B06
> node tools/verify-readers.mjs
PASS ZERO-READER keys=1743
CODE_COUNT=0
```

体积检查执行 `Get-ChildItem src,tests -Recurse -File`，按 `.git/hooks/pre-commit:18` 的代码后缀筛选并计数 `Length > 20000`。收尾重取指纹，仍与派单相符。

```text
> node D:/tmp/b05-fp.cjs
FILE=1222 BYTES=87043
SHA=2bd13b9cd03f48ce1d2f653e80f9e90ef1099ddb8b4951372ba246afacdbafe8
```

本结论适用于 W2 和注明的直接影响边。项目全量 Node 门禁未重跑。仓库写入限本报告，未提交、未接生产、未使用真实凭据。
