B12_M6_SECOND_R4: FAIL/1

# B12 M6 二审 r4

范围为 `B12-m6-r9-second.md` 留下的 F-05、F-08，及 r10 改动和直接消费方。以 r7、r9 二审临时快照复核 r8 至 r10 的改动与回归证据。

| 编号 | 状态 | 本轮实测 |
| --- | --- | --- |
| F-05 | **OPEN** | `</textarea-note>`、`</script-note>`、`</script2>` 和正常闭合均通过。结束标签名后的 U+00A0 仍会让扫描提前退出，归档复查误恢复停用账号。 |
| F-08 | **CLOSED** | 两种作者顺序的完整 HTTP 响应相同。SQLite 各只入队 `D:601` 一条弱证据，自动绑定均为 0。直接 URL 和短链共用平台及 UID 约束。 |

## F-05 · 原始文本提前退出仍会触发误恢复

类别为 `REVIEW.md` §1.1。DEBT-11⑤ 的正向主页证据须来自真实元素。`src/server/account-health/page-identity.js:88-98` 已改用 ``new RegExp(`</${name}(?=[\\s/>])`, 'ig')``。JS 的 `\s` 包含 U+00A0。HTML 在 `textarea` 与 `script` 结束标签名处识别的空白限于 ASCII。 [HTML Standard · RCDATA](https://html.spec.whatwg.org/multipage/parsing.html#rcdata-end-tag-name-state) · [HTML Standard · script data](https://html.spec.whatwg.org/multipage/parsing.html#script-data-end-tag-name-state)

以 HTTP 200、可信 `/users/18026`、`text/html`、空身份头及匹配 UID 的画师 API 夹具回放。以下是两个独立输入，`\u00a0` 经 JavaScript 模板字符串生成实际码点：

```js
const meta = `<meta name="preload-data" content='{"user":{"18026":{"userId":"18026"}}}'>`;
const bodies = [
  `<textarea></textarea\u00a0>${meta}</textarea>`,
  `<script type="text/plain"></script\u00a0>${meta}</script>`,
];
```

| 输入 | Chrome DOMParser | `classifyObservation` | 画师查询 | `reviewArchivedAccounts()` | SQLite 终态 |
| --- | --- | --- | --- | --- | --- |
| `textarea-note` / `script-note` / `script2` | 各 `meta=0, metaInText=true` | `uncertain/not_normal_homepage` | 各 0 次 | 各 `{checked:1,restored:0}` | `disabled` |
| 真正 `</textarea>` / `</script>` / 带 TAB 的 `</script\t>` 后接真实 meta | 各 `meta=1, metaInText=false` | `success/same_account_homepage` | 各 1 次 | 各 `{checked:1,restored:1}` | `active` |
| `</textarea\u00a0>` / `</script\u00a0>` | 各 `meta=0, metaInText=true` | **`success/same_account_homepage`** | **各 1 次** | **各 `{checked:1,restored:1}`** | **`active`** |

在临时镜像执行 `node --test --test-name-pattern='independent raw-text' tests/unit/b12/_independent-r4-probe.mjs`，退出 1，失败断言仅列出 `textarea nbsp`、`script nbsp`。探针复用 `946-meta-attr-lexer.test.mjs:15-115` 的分类入口和已迁移 SQLite 夹具，对每个输入同时运行 Chrome `DOMParser` 和真实归档复查。U+00A0 两例应得到 `uncertain/not_normal_homepage`、0 次画师查询、`{checked:1,restored:0}` 并保持 `disabled`。

实际路径为 `page-identity.js:88-108,135-140` 将文本中的 meta 送入正向结构判定，`probe-verdict.js:45-51,59` 接受随后匹配的 UID，`probe-runner.js:119-138` 据此提交归档恢复。该结果与 r9 同属 F-05 的原始文本结束边界误判。F-05 在二审 r2、r3、r4 连续 OPEN，触及 `REVIEW.md` §4.1 熔断线。

## F-08 · 显式 UID 按候选集合筛选

`src/server/identity/input-resolve.js:60-70` 在适配器查询前统一核对 `input.platform`，作品解析成功后按 `candidate.accountUid === String(input.accountUid)` 保留匹配对象。`:84-88,255-260` 是同一函数的两个 URL 调用点。保留下来的对象携带原有 `strength` 和 `evidence`，`identify.js:18-36` 继续负责入队或关联。旧式主页跳作品页的回归用例通过，匹配的短链保留明确证据。

在临时镜像执行 `node --test --test-name-pattern='independent API' tests/integration/b12/_independent-r4-api.mjs`，退出 0，6 项通过。探针复用 `_identify-harness.js` 的真实 `POST /api/identify`，换序回放同一 D 站作品，并查询实际 `binding_candidate` 表。

| 输入 | HTTP 响应 | SQLite 待确认记录 | 自动绑定 |
| --- | --- | --- | --- |
| `alpha beta`，UID `601` | `200 / ok`，仅 `D:601`，`weak`，`evidence:[]`，`queued:true`，`candidateId:1` | `D:601` 一条，`pending`，`evidence:[]` | 0 |
| `beta alpha`，UID `601` | 与上一例完整响应逐字段相等 | 与上一例相同 | 0 |
| 直接 D 站作品 URL，平台 `P` | `200 / uncertain`，候选为空，作品查询夹具仍未消费 | 0 | 0 |
| P 站短链，UID `9001` | `200 / ok`，`P:9001`，`strong`，保留原作品 `cross_link` | 0 | 1 |
| 同一短链，UID `18026` | `200 / uncertain`，候选为空 | 0 | 0 |

## Diff 与闭环抽核

- 按 SHA-256 对比两轮二审镜像的 `src/` 和 `tests/`。r7 → r9 共 4 件修改、3 件新增。r9 → r10 只改 `page-identity.js`、`input-resolve.js` 及对应的 `946-meta-attr-lexer.test.mjs`、`835-homepage-work-endpoint.test.mjs`。三个候选的 `package.json`、`vite.config.js` 字节一致。
- 将 r10 的两个改动用例放入 r9 临时镜像，执行 `node --test --test-concurrency=1 tests/unit/b12/946-meta-attr-lexer.test.mjs tests/integration/b12/835-homepage-work-endpoint.test.mjs`。两例按产品行为变红，实际为 `10 tests / 8 pass / 2 fail`，退出 1。r9 的 `textarea-note` 判为 `success`，`alpha beta` 同时返回 601、602。r10 的相同用例转绿。
- r8 的 `data-template` 伪属性、`preload-data-debug`、旧式主页跳作品页及 r9 外层属性内嵌 meta 反例通过。F-07 的直接消费方复跑通过，403／429 保留会话，429 登记冷却，三站 2xx 挑战保留 `uncertain` 且零绑定。闭环抽样也覆盖 831 主页识别和 920 DPY 失败提示。
- 两处改动沿现有模块接口调用。主页词法只供 `confirmHomepageIdentity` 生成主页证据，生产消费方为 `probe-verdict.js:46`。作品 URL 分派仍由 `resolveIdentifyInput` 提供给 `identify.js:11`，绑定写入留在现有绑定路径。本轮新增导出、深引用、继承、未登记模块级写状态均为 0。原始文本边界与作品平台约束各由一处负责。

## 独立运行与账目

| 命令或核对 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1 tests/unit/b12/946-meta-attr-lexer.test.mjs tests/unit/b12/946-debt11-production-baseurl.test.mjs tests/integration/b12/835-homepage-work-endpoint.test.mjs tests/integration/b12/835-short-link-work.test.mjs` | exit 0，32 项通过，0 失败，0 跳过。含真实归档 `{checked:1,restored:0}` 和 `main.js` 无地址覆盖时的正向恢复。 |
| `node --test --test-concurrency=1` 加 835、831、946 主页集成、账号健康与平台单元／集成、DPY 和 920 回执用例 | exit 0，368 项，367 通过，0 失败，1 跳过。跳过项为既有 `r5 B1 监听不过`。 |
| `npm.cmd run build` | exit 0，`747 modules transformed`，16.58 秒。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，`zip_compared=true`。 |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，158 已实现 / 3 待依赖 / 1 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | exit 0，`SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| 按钩子后缀检查 `src/`、`tests/` 中 `Length -gt 20000` 的文件 | `CODE_COUNT=0`，`src/server/main.js=19763 B` |

`fill.json` 与 `rule-table.md` 的 162 行逐字段比对，810 个字段，`different=0`。835 在 `fill.json:50-55`／`rule-table.md:18` 的 `input-resolve.js:75,255`、946 在 `fill.json:833-838`／`rule-table.md:129` 的 `page-identity.js:23-162` 和两条整改用例均存在。`946` 的账面状态随两载体原值记录，F-05 的运行结论见上。

按 `src/`、`tests/`、`tools/` 正斜杠相对路径排序，逐项拼接路径、NUL、单文件 SHA-256 原始字节、LF 后复算。首末两次均为 `files=1392 totalBytes=6902466 fingerprint=56ed65bb6e72dc7efea3ee20b355659f4cb769c5e467aa50a5e233a3c4972277`。候选文件与测试镜像逐字节相同。构建、SQLite 库、探针与归属快照均落临时目录。

B12_M6_SECOND_R4_END: closed=1/2 fail=1 warn=0
