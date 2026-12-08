# CLOSING-30 · B04 独立审核 r4

## 候选与范围

派单标记 `BATCH=B04 / SEQ=239`，基线为同席位 `artifacts/closing-30/review-r3.md`。复核 F-01、F-11、`rem-r3` 差异与直接消费方，并单独验证 seq 239 对应的端口登记链。

候选 HEAD `b3664b9be705d242d4ed39a5c3ca877b5ed3c05e`。开跑取证期间，`src/`、`tests/`、B04 两份账目及 `artifacts/acceptance/` 共 1691 个文件，汇总 SHA-256 `678f84d605eda0eb8c3381ad240262b6a2d5ee795e12a93ebb9797208ac3a51f`。算法沿用 r3，按路径排序后汇入 UTF-8 相对路径、NUL、内容 SHA-256 二进制摘要。

## F-01 · 未闭合 · Y 目录损坏条目仍可形成完成证据

类别为目录身份校验与遍历状态断裂，适用 `REVIEW.md §1` 第 1、2 类。seq 135 的有效原件 G-CAND-142（`G_CURRENT_EFFECTIVE_CLEAN.json:900–903`）要求 S04 的完成状态和已存游标均有可信的作品 ID 依据。

- 上轮的 `posts:[null]` 及新增用例中的混合损坏页已正确拒绝。`135-y-resume-boundary.test.mjs:168–234` 通过。回环重跑得到 `adapterOK=false / workCount=0 / failed_retryable / unfinished / checked=null`。额外的缺 ID、0、小数三个样本也得到 `posts_failed:read_failed`。
- `src/server/platform/adapters/yandere.js:107–109` 对原始 ID 做 `Number(post.id)` 转换后才判定，用 `String(post.id)` 作为身份键。`true` 会通过正整数判定，`[9021]` 也会通过。有效性被再算一次（同文件 `:129–131`），两次都接受损坏 ID。`:117` 因此把这类短页当成目录结束。
- `src/server/platform/works/record-fetcher.js:107–115` 接收成功目录并透传 PID，`src/server/crawl/engine.js:202,223–243` 写入作品、游标和完成状态。第 1 页 20 个合法作品、第 2 页 1 条损坏作品的独立回环实测如下，任务详情来自迁移后的 SQLite 真库。

| 第 2 页的 `id` | 适配器 | 真实任务详情 | `work_source` |
| --- | --- | --- | --- |
| `true` | `ok=true / invalidPost=false / works=21 / sourcePid="true"` | `done / finished / checked=21 / cursor="true"` | 存在 `source_pid='true'` |
| `[9021]` | `ok=true / invalidPost=false / works=21 / sourcePid="9021"` | `done / finished / checked=21 / cursor="9021"` | 存在由数组 ID 产生的 `source_pid='9021'` |

同一信任边界仍接受不符合协议的响应，且造成写库和误报完成。r3 已登记该根因触发熔断，本轮维持该分诊，交主控按 `REVIEW.md §4.1` 处理。

### 可复跑的独立反例

在仓库根目录执行。只在进程内替换 r3 回环探针的响应夹具，生产模块按候选原样加载。结果看两组 `malformed`，探针退出 0 表示完成观测。

```powershell
@'
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
const probe = new URL('./artifacts/closing-30/probe-rem-r3.mjs', import.meta.url);
const old = readFileSync(probe, 'utf8');
const needle = "{ posts: [null], tags: {} }";
if (!old.includes(needle)) throw Error('fixture anchor missing');
for (const id of [true, [9021]]) {
  const suffix = typeof id === 'boolean' ? 'boolean' : 'array';
  const injected = old.replace(needle, `{ posts: [{ ...pageTwo[0], id: ${JSON.stringify(id)} }], tags: {} }`)
    .replace('checked: y.checked,', `checked: y.checked, cursor: y.cursor,
      invalidPidStored: Boolean(crawl.db.prepare("SELECT 1 FROM work_source WHERE source_pid=?").get(${JSON.stringify(String(id))})),`)
    .replace('    single: single.works[0].tagTypes,', `    case: '${suffix}', lastPid: malformed.works.at(-1)?.sourcePid,`);
  const target = new URL(probe.href + '?case=' + suffix);
  const hook = registerHooks({load(url, context, next) {
    return url === target.href ? { format: 'module', shortCircuit: true, source: injected } : next(url, context);
  }});
  try { await import(target.href); } finally { hook.deregister(); }
}
'@ | node --disable-warning=ExperimentalWarning --input-type=module -
```

## F-11 · 已闭合 · 标签分类随响应页归属

- 包内 `GM_F03.json` 的 GM-209／GM-309 由 B02 seq 604／609 承接。本轮核其在 B04 正常抓取所消费的分页路径。适配器 `yandere.js:98–114,122–136` 将分类表随各页作品传到原有标签转换。记录层 `record-fetcher.js:110–115` 透传，准入通过 `metadata.js:21–27,64–85` 写既有 `work_meta`，读取通过 `metadata.js:55–56` 返回同一事实。直接读方 `waterfall/repository.js:88,108` 与 `PreviewToolbar.vue:132–140` 继续消费同一 `tagTypes` 契约。
- `609-page-tag-types.test.mjs:74–102` 两例通过。第 1 页 9001 保有 `first_character=character`，第 2 页 9021 保有 `second_copyright=copyright`。空末页时 9001 的分类保留，检查数为 20。额外用两页都出现的 `shared_tag` 复验，真元数据读口对 9001 返回 `character`，对 9021 返回 `copyright`。各页没有互相覆盖。合法单页 `adapters.test.js:105–123` 通过。
- `konachan.js:8,18` 复用相同客户端，集成协议用例通过。D 的分类仍来自作品行自带字段（`danbooru.js:16–33`）。单页查询端点和原有消费者仍经原导出面与字段契约。

- 对 F-11 追加两轮真引擎回环复验。同一 21 部作品经过 `[1,2,1,2]` 两轮请求。首轮 9001 为 `old_character=character`，第二轮改为 `new_character=character`，末页 9021 的 `tail_series=copyright` 保留。两轮作品源记录数均为 21，第二轮发布数为 0。`tests/integration/platform/works.test.js:83` 与 `tests/unit/platform/works-metadata.test.js:33,46` 的读写回归亦通过。

## 本轮账目与直接回归

- 内存运行原导出器，B04 规则表与盘上逐字节相等（SHA-256 `db6a78ecde821f8e491c0cde2e8c726f991943138c202430a9226b0d9efb84b4`），与 r3 同值。工作矩阵 555 行、10 列，相对 HEAD 的 24 条变更与 `fill.json` 四个判定列逐条相等，权威前六列差异为 0。工作矩阵第 136 行和 B04 同步将 seq 135 记为「已实现」，本轮完成语义仍受 F-01 反例阻断。
- seq 239 对应 G-CAND-251，约束跨 Pixiv 图像口与元数据口的上游节点和出口公网 IP 唯一性。真库、真端口池的 `tests/integration/crawl/port-observer.test.js:204,234,269,300` 与 `tests/unit/crawl/port-observer.test.js:139` 均通过，覆盖唯一登记、冲突隔离、失败不登记和证据读面。工作矩阵第 240 行沿用 HEAD 中的原行号，`loc`、`ev` 与 B04 目前的符号和用例名互指不同步，登记为既存锚点漂移。当前有效证据见以上用例。
- 内存归属快照 `modules=506 / state=29`。适配器仍导出 `createMoebooruClient`、`toPostedAtMs`，实际静态消费者为 D、K、注册与客户端装配。页表、作品集合与去重集合均在当前调用中持有。按导出面与消费者核对，整页处理、标签分类与作品身份都属于同一来源协议解析职责。无新增内部访问、公开面、继承或模块级可变状态。快照按文件名前缀索引不到 239、604，前者有上述 239 命名用例，后者由 609 文件中的两条 609/604 用例覆盖。

## 五项判据

| 最高要求 | 本轮复核 |
| --- | --- |
| 功能完整 | F-11 和 seq 239 登记链通过。F-01 仍存在假完成及无效游标，功能完整性未成立。 |
| 模块化 | 所核改动经公开适配器和现有注入契约接入，领域用例独立运行。改动模块内的可变集合只活在当次调用中，无新增继承、跨模块内部访问或超限文件。 |
| 禁止补丁套补丁 | 标签分类沿单一适配器、记录和元数据链交付。F-01 的身份判定在适配器内重复执行，完成路径共同接受了错误类型。 |
| 禁止给不存在的东西加判定、校验 | 所核改动未增公开面。F-01 将无效响应里的值当成实存作品身份，保存为作品和游标。 |
| 良好的修改空间 | 标签归属按响应页保留，后续写读共用现有元数据契约。F-01 同一身份的两处判定需要保持口径一致，详见反例。 |

## 独立运行证据

| 命令或范围 | 实际输出 |
| --- | --- |
| 原样定向运行 `135-y-resume-boundary.test.mjs`、`609-page-tag-types.test.mjs`、`adapters.test.js`、`135-source-progress-facts.test.mjs`、`136-y-recheck-count.test.mjs` | `20 tests / 20 pass / 0 fail`，退出 0。 |
| `node --import ./artifacts/closing-30/rem-r3-red.mjs --test --test-concurrency=1 --test-reporter=tap tests/integration/crawl/135-y-resume-boundary.test.mjs tests/integration/crawl/609-page-tag-types.test.mjs` | `6 tests / 3 pass / 3 fail`，退出 1。红态精确命中 F-01 的已修样本和 F-11 的两例。替换仅在测试子进程内生效。 |
| 定向运行集成与单元两份 `crawl/port-observer.test.js` | `17 tests / 17 pass / 0 fail`，退出 0。 |
| 定向运行 `integration/platform/works.test.js`、`unit/platform/works-metadata.test.js`、`integration/platform/port-pool.test.js`、`integration/platform/92-eight-ports-consumers.test.mjs` | `20 tests / 20 pass / 0 fail`，退出 0。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B04` | `PASS BATCH-TABLE B04`，退出 0。290 已实现、24 待依赖、1 未实现。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=2079`，退出 0。 |
| `Get-ChildItem src,tests -Recurse -File` 按钩子受限后缀筛选 `Length -gt 20000` | `CODE_COUNT=0 / CODE_FILES=1524 / MAX=19926`，最大文件 `tests/integration/waterfall/view.test.js`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，退出 0。102 文件、536 G、572 nonG，`zip_compared=true`。 |
| `node tools/check-dispatch.mjs artifacts/closing-30/dispatch-review-r4.md` | `OK artifacts/closing-30/dispatch-review-r4.md (11 lines)`，退出 0。 |
| `git -c core.whitespace=cr-at-eol diff --check -- src tests artifacts/B04 artifacts/acceptance` | 退出 0。 |


### 全仓串行门禁

`node --test --test-concurrency=1` 退出 0，实测 `2955 tests / 2954 pass / 0 fail / 0 cancelled / 1 skipped / 0 todo`，耗时 `934575.6877 ms`。跳过项为 `r5 B1 监听不过：不发起探测、整口不合格`，运行输出说明候选口均被外部占用，无法构造该环境分支。

全量结束后复查 HEAD 与候选 1691 个文件汇总 SHA-256 均与开跑取证一致。受限 1524 个代码文件复查 `CODE_COUNT=0 / MAX=19926`。

## 结论

F-11 已关闭。F-01 仍可将非作品 ID 写入库和 Y 游标，并对损坏目录报遍历结束。全仓及结构门禁结果已经记录，F-01 的独立回环反例成立，审核判 FAIL。

CLOSING30_AUDIT_R4: FAIL
