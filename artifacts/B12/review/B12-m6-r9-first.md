B12_M6_FIRST_R9: PASS

# B12 M6 一审 r9

复核基线为 `artifacts/B12/review/B12-m6-r8-first.md`。按 `REVIEW.md` §4.2 只核查 F-05 根因闭合、r9 Diff 及直接消费方回归。

## 候选与门禁

候选指纹按 `src/`、`tests/`、`tools/` 相对路径默认排序，逐项拼接路径、NUL、单文件 SHA-256 原始 32 字节及 LF 后复算：

```text
files=1392 totalBytes=6899348 fingerprint=5aa711b2ac257722142996753873002e4cd5d9d5c583b8eabcd9a19df7aea271
```

与派单一致；测试与构建后再次复算不变。Node `v24.21.0`。

| 命令 | 实际输出 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，158 已实现 / 3 待依赖 / 1 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | exit 0，`SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| `Get-ChildItem src,tests -Recurse -File` 按钩子后缀过滤 `Length -gt 20000` | `CODE_COUNT=0`，`src/server/main.js=19763 B` |

`page-identity.js` 为 6117 B。`npm.cmd run build` 实际 `✓ 747 modules transformed.`、`✓ built in 17.09s`、`BUILD_EXIT=0`。

## F-05 复核

**状态：CLOSED。**

`src/server/account-health/page-identity.js:35-114` 已把 `<meta>` 收集改为文档级扫描：`:38 metaTagBodies` 按 `<` 顺序越过注释、声明、结束标签和普通开始标签；普通开始标签内以双引号/单引号状态整段消费属性值，外层属性里的 `<meta ...>` 不再成为元素起点；`:88` 对 `script`/`style`/`title`/`textarea` 原始文本整段跳过；`:114 hasProfileStructure` 已删除原先重复的注释/`script`/`style` 正则替换，边界判定只保留这一处。

独立回放 `classifyObservation`，结果如下：

```text
outer-div-attr        {"verdict":"uncertain","reason":"not_normal_homepage"} calls=0
outer-attr-gt         {"verdict":"uncertain","reason":"not_normal_homepage"} calls=0
title-raw             {"verdict":"uncertain","reason":"not_normal_homepage"} calls=0
textarea-raw          {"verdict":"uncertain","reason":"not_normal_homepage"} calls=0
script-raw            {"verdict":"uncertain","reason":"not_normal_homepage"} calls=0
style-raw             {"verdict":"uncertain","reason":"not_normal_homepage"} calls=0
comment               {"verdict":"uncertain","reason":"not_normal_homepage"} calls=0
positive              {"verdict":"success","reason":"same_account_homepage"} calls=1
positive-after-quoted-gt {"verdict":"success","reason":"same_account_homepage"} calls=1
```

其中 `outer-div-attr` 为 r8 报告中的 `<div data-x="<meta ...>">`；`outer-attr-gt` 额外把 `>` 放进外层属性值，仍不误识别。`positive-after-quoted-gt` 证明普通开始标签的属性引号不会吞掉其后的真实 `<meta>`，没有以牺牲正常主页为代价。

真实归档复查消费方使用临时 SQLite、真实 `createAccountHealthServices`、已置 `disabled` 的 P 账号和同一外层属性伪结构，实际输出：

```text
seeded {"applied":true,"state":"disabled"}
result {"checked":1,"restored":0}
state disabled
requests ["https://www.pixiv.net/users/18026"]
```

伪结构没有触发 `/ajax/user/18026?full=1`，也没有经 `probe-runner.js:121-136` 的恢复写回路径改写账号状态。新增用例 `tests/unit/b12/946-meta-attr-lexer.test.mjs` 四例全过，包含该真实归档复查断言。

定向回归：

```text
node --test --test-concurrency=1 'tests/unit/b12/*.test.mjs' 'tests/integration/b12/*.test.mjs' 'tests/unit/account-health/*.test.js' 'tests/integration/account-health/*.test.js' 'tests/unit/platform/*.test.js' 'tests/integration/platform/*.test.js'
tests 639 / pass 638 / fail 0 / skipped 1
EXIT=0
```

`tests/unit/b12/946-meta-attr-lexer.test.mjs` 单独复跑为 `tests 4 / pass 4 / fail 0 / skipped 0`。跳过项为既有 `r5 B1 监听不过`，环境无法构造监听失败，不计本轮回归。

## 账目与结构

`fill.json` 与 `rule-table.md` 的 946 行 `loc`、`ev`、`status` 逐字一致；946 的 `loc` 含 `src/server/account-health/page-identity.js:23-162`，锚点文件存在并覆盖至 EOF。835、946 两行锚点均无 `MISSING`、无 `OUT_OF_RANGE`。

本轮 Diff 只改 `page-identity.js` 的主页结构词法及其用例。`metaTagBodies`、`RAW_TEXT_ELEMENTS`、`TAG_NAME_RE` 均为模块私有，没有新增导出；无 `extends`、无未登记模块级可变状态、无新增跨域内部字段访问。移走“主页响应结构与身份证据”这一问题后，`preloadData`、`hasProfileStructure`、`confirmHomepageIdentity` 的输出一起失效，职责仍为单一问题。

B12_M6_FIRST_R9_END: closed=1/1 fail=0 warn=0
