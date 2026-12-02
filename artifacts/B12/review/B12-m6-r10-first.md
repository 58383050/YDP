B12_M6_FIRST_R10: PASS

# B12 M6 一审 r10

基线为 `artifacts/B12/review/B12-m6-r9-second.md`（`B12_M6_SECOND_R3: FAIL/2`，F-05、F-08）。本轮只核查 F-05、F-08 的根因闭合、r10 Diff 及直接消费方；F-07 已由 r8／二审 r3 关闭，不在本轮重开。Node `v24.21.0`。

## 候选与门禁

按 `src/`、`tests/`、`tools/` 相对路径排序，逐项拼接路径、NUL、单文件 SHA-256 原始 32 字节及 LF 后复算：

```text
files=1392 totalBytes=6902466 fingerprint=56ed65bb6e72dc7efea3ee20b355659f4cb769c5e467aa50a5e233a3c4972277
```

与派单候选指纹一致；构建与测试后复算不变。

| 命令 | 实际输出 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，158 已实现 / 3 待依赖 / 1 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | exit 0，`SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| 钩子后缀过滤 `src/`、`tests/` 中 `Length -gt 20000` | `CODE_COUNT=0`，`src/server/main.js=19763 B` |
| `npm.cmd run build` | `✓ 747 modules transformed.`，`✓ built in 20.35s`，`BUILD_EXIT=0` |

## 复核结论

| 编号 | 状态 | 结论 |
| --- | --- | --- |
| F-05 | **CLOSED** | 原始文本结束标签改为按完整终止符识别；`</textarea-note>`、`</script-note>`、`</script2>` 不再提前退出原始文本，真实 `</script>`／`</textarea>` 仍正常退出。 |
| F-08 | **CLOSED** | `resolveWork` 对全部候选按显式 `accountUid` 筛选；两个 URL 入口共用该约束，D 站多作者作品不再随作者顺序变化，只入队匹配 UID。 |

### F-05 · 原始文本结束标签词法

`src/server/account-health/page-identity.js:90` 使用：

```js
const close = new RegExp(`</${name}(?=[\\s/>])`, 'ig');
```

结束标签名后必须是空白、`/` 或 `>`，因此 `</textarea-note>`、`</script-note>`、`</script2>` 均不构成完整结束标签；`metaTagBodies` 继续停留在原始文本模式，文本内的 `<meta>` 不会被收集。真实 `</textarea>`、`</script>`、`</SCRIPT>`、`</script >` 仍能正常结束原始文本。

独立 `classifyObservation` 复跑实际输出：

```text
textarea-note          uncertain calls=0
textarea2              uncertain calls=0
script-note            uncertain calls=0
script2                uncertain calls=0
title-note             uncertain calls=0
style-note             uncertain calls=0
outer-attr             uncertain calls=0
comment                uncertain calls=0
real-textarea          success   calls=1
real-script            success   calls=1
positive               success   calls=1
```

真实归档复查由 `tests/unit/b12/946-meta-attr-lexer.test.mjs:153` 的用例「946⑤ 原始文本结束标签不得被连字符前缀提前终止」覆盖：对 `textarea` 与 `script` 两例分别经真实 `createAccountHealthServices.reviewArchivedAccounts()` 断言 `{checked:1,restored:0}`、请求面只有主页 URL（画师 `/ajax/user` 查询 0 次）、账号保持 `disabled`。同文件的 `data-template`、`preload-data-debug`、外层属性内嵌 `<meta>` 及真实归档复查用例均通过，未因本轮收紧结束标签而回归。

### F-08 · 显式 `accountUid` 候选集合筛选

`src/server/identity/input-resolve.js:60-70` 的 `resolveWork` 先按 `input.platform` 过滤作品来源，再在作品解析成功后用 `candidate.accountUid === String(input.accountUid)` 筛选全部候选；有匹配时返回匹配候选本身，保留其 `strength`／`evidence`，无匹配返回 `UNCERTAIN`。短链终点分支（`:84-88`）与直接作品 URL 分支（`:255-260`）都委托 `resolveWork`，平台与 UID 约束不再在入口处重复判断。

`tests/integration/b12/835-homepage-work-endpoint.test.mjs:88` 的用例「835 D 多作者作品按显式 accountUid 过滤候选且不随作者顺序变化」经真实 `POST /api/identify`、D 站适配器与 SQLite 验证：`alpha beta` 与 `beta alpha` 两件作品在 `platform:'D', accountUid:'601'` 下均得到完全一致的

```text
[{ platform:'D', accountUid:'601', strength:'weak', queued:true }]
```

不包含 `602`，`repo.listAllAccounts()` 为空，零自动绑定。同文件 `:62-86` 的直接 P 作品 URL 匹配／不匹配两例继续通过：匹配保持强证据并绑定，不匹配返回 `uncertain`、零候选、零绑定。`835-short-link-work.test.mjs` 与 `835-homepage-work-endpoint.test.mjs` 共同覆盖两个 URL 入口。

## 账目与结构

- `artifacts/B12/fill.json` 与 `artifacts/B12/rule-table.md` 的 835、920、946 行逐项比较 `loc`／`plan`／`ev`／`status`，全部 `MATCH`；两载体均为 `已实现`。
- 锚点均在文件范围内且指向对应实现：`src/server/identity/input-resolve.js:75`（`resolveHomepage`）、`:255`（`resolveIdentifyInput`）；`src/server/account-health/page-identity.js:23`（`parseAttributes`）、`:162`（模块末尾）；`src/server/platform/failure.js:57`（2xx challenge 映射）。无 `MISSING`、无 `OUT_OF_RANGE`。
- 改动文件体积：`page-identity.js=6234 B`、`input-resolve.js=12989 B`、`failure.js=4935 B`，均低于 20000 B。
- 本轮相关实现未见新增 `extends`、未登记模块级可变状态或新增无调用方公开面。`page-identity.js` 只承担主页身份证据，`input-resolve.js` 只承担输入归一；`hasProfileStructure` 直接复用 `metaTagBodies` 的词法结果，不再保留旧的正则替换，同一事实只有一个权威实现。

## 实测

```text
node --test --test-concurrency=1 tests/unit/b12/946-meta-attr-lexer.test.mjs tests/unit/b12/946-debt11-production-baseurl.test.mjs tests/integration/b12/835-homepage-work-endpoint.test.mjs tests/integration/b12/835-short-link-work.test.mjs
tests 32 / pass 32 / fail 0 / skipped 0

node --test --test-concurrency=1 'tests/unit/b12/*.test.mjs' 'tests/integration/b12/*.test.mjs' 'tests/unit/account-health/*.test.js' 'tests/integration/account-health/*.test.js' 'tests/unit/platform/*.test.js' 'tests/integration/platform/*.test.js'
tests 641 / pass 640 / fail 0 / skipped 1

node --test --test-concurrency=1 'tests/integration/b12/831-*.test.mjs' 'tests/integration/b12/835-*.test.mjs' 'tests/unit/b12/835-*.test.mjs' 'tests/unit/account-health/*.test.js' 'tests/integration/account-health/*.test.js'
tests 162 / pass 162 / fail 0 / skipped 0
```

域测试的 1 条 skip 为既有 `r5 B1 监听不过` 环境不可构造用例，与本轮改动无关。

B12_M6_FIRST_R10_END: closed=2/2 fail=0 warn=0
