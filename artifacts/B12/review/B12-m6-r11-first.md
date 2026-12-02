B12_M6_FIRST_R11: PASS

# B12 M6 一审 r11

基线为 `artifacts/B12/review/B12-m6-r10-first.md`；本轮按 `REVIEW.md` §4.2 只核查 F-05 熔断重设计、r11 Diff 及直接消费方回归。二审 r4 的 F-05 根因是 JS `\s` 把 U+00A0 当作 HTML 空白；r11 已改为 WHATWG ASCII 空白字符状态机。Node `v24.21.0`。

## 候选与门禁

按 `src/`、`tests/`、`tools/` 相对路径排序，逐项拼接路径、NUL、单文件 SHA-256 原始 32 字节及 LF 后复算：

```text
files=1392 totalBytes=6906200 fingerprint=28cbd76794b5ed0f7760083fef3d005a6e9b9af281a65e983dac39e52f5016c7
```

与派单候选指纹一致；构建与测试后复算不变。

| 命令 | 实际输出 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，158 已实现 / 3 待依赖 / 1 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | exit 0，`SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| 钩子后缀过滤 `src/`、`tests/` 中 `Length -gt 20000` | `CODE_COUNT=0`，`src/server/main.js=19763 B`，`page-identity.js=7383 B` |
| `npm.cmd run build` | `✓ 747 modules transformed.`，`✓ built in 18.45s`，`BUILD_EXIT=0` |

## 复核结论

| 项目 | 状态 | 结论 |
| --- | --- | --- |
| F-05 | **CLOSED** | 标签/属性词法已由字符状态机承担，ASCII 空白边界与 WHATWG 一致；NBSP 原始文本结束、标签名、属性名、无引号属性值均保持 `uncertain`、画师查询 0 次、停用账号 `disabled`。 |
| 直接消费方 | **PASS** | 唯一生产消费方 `probe-verdict.js:5,46` 未改调用契约；账号健康域 122/122 通过，B12 与平台域 644 条中 643 通过、0 失败、1 条既有环境 skip。 |

### F-05 · WHATWG ASCII 空白字符状态机

`src/server/account-health/page-identity.js` 已删除 `ATTRIBUTE_RE`、`TAG_NAME_RE`、`parseAttributes` 及结束标签正则；文件中保留的唯一正则是 `decodeEntities` 的实体替换，不参与标签/属性词法。关键实现：

- `:21` `ASCII_WHITESPACE = {'\t','\n','\f','\r',' '}`；`:23` `isHtmlWhitespace`；`:27` `isAsciiAlpha`。U+00A0、VT、NUL 等不是 HTML 空白。
- `:33` `readTag`：标签名读到 ASCII 空白 / `/` / `>`；属性名读到 ASCII 空白 / `/` / `=` / `>`；双引号、单引号值整段消费，引号内 `>` 不结束标签；无引号值止于 ASCII 空白或 `>`；同名属性保留首个；`/>` 结束；EOF 前无 `>` 返回 `null`。
- `:86` `skipRawText`：`</name` 后仅 ASCII 空白、`/` 或 `>` 构成结束标签；随后由 `readTag` 消费到真正 `>`。`</textarea-note>`、`</textarea\u00a0>`、`</script2>` 都留在原始文本内。
- `:108` `metaAttributes`：按文档顺序越过注释、`<!...>`／`<?...>`、结束标签、原始文本与普通标签；只有数据状态下标签名精确为 `meta` 才收集属性表。外层属性引号内的 `<meta>` 不会被当作元素起点。
- `:148` `preloadData` 使用 `attrs.get('name') === 'preload-data'` 全等比较；`:158` `hasProfileStructure` 不再做任何注释／script／style 正则替换；`:178` 仍只有 `confirmHomepageIdentity` 一个导出。

独立 `classifyObservation` 复跑实际输出：

```text
textarea-nbsp          uncertain not_normal_homepage  calls=0
script-nbsp            uncertain not_normal_homepage  calls=0
meta-name-nbsp         uncertain not_normal_homepage  calls=0
attr-name-nbsp         uncertain not_normal_homepage  calls=0
unquoted-nbsp          uncertain not_normal_homepage  calls=0
unquoted-vt            uncertain not_normal_homepage  calls=0
unquoted-ff            success   same_account_homepage calls=1
unquoted-lf            success   same_account_homepage calls=1
unquoted-cr            success   same_account_homepage calls=1
script-tab             success   same_account_homepage calls=1
script2                uncertain not_normal_homepage  calls=0
textarea-note          uncertain not_normal_homepage  calls=0
outer-attr             uncertain not_normal_homepage  calls=0
comment                uncertain not_normal_homepage  calls=0
endtag-attr-meta       uncertain not_normal_homepage  calls=0
endtag-attr-then-real  success   same_account_homepage calls=1
div-title-quoted-gt    success   same_account_homepage calls=1
div-title-meta         uncertain not_normal_homepage  calls=0
positive               success   same_account_homepage calls=1
```

真实 `createAccountHealthServices.reviewArchivedAccounts()` 独立探针（预置停用 P 账号，真实迁移 SQLite）：

```text
textarea-nbsp  {"checked":1,"restored":0} state=disabled requests=1 ajax=0
script-nbsp    {"checked":1,"restored":0} state=disabled requests=1 ajax=0
script-tab     {"checked":1,"restored":1} state=active   requests=2 ajax=1
positive       {"checked":1,"restored":1} state=active   requests=2 ajax=1
```

`tests/unit/b12/946-meta-attr-lexer.test.mjs` 的 8 个用例全部通过，包含 NBSP 原始文本、NBSP 标签/属性/无引号值、连字符前缀、外层属性内嵌 meta、ASCII Tab 与常见主页正例；`946-debt11-production-baseurl.test.mjs` 与 `946-profile-homepage.test.mjs` 同时通过。

### 直接消费方回归

`page-identity.js` 的唯一生产消费方仍是 `src/server/account-health/probe-verdict.js:5,46`，调用签名未变；`probe-runner.js` 的归档恢复路径未改。账号健康域：

```text
node --test --test-concurrency=1 'tests/unit/account-health/*.test.js' 'tests/integration/account-health/*.test.js'
tests 122 / pass 122 / fail 0 / skipped 0
```

B12 与平台域：

```text
node --test --test-concurrency=1 'tests/unit/b12/*.test.mjs' 'tests/integration/b12/*.test.mjs' 'tests/unit/account-health/*.test.js' 'tests/integration/account-health/*.test.js' 'tests/unit/platform/*.test.js' 'tests/integration/platform/*.test.js'
tests 644 / pass 643 / fail 0 / skipped 1
```

skip 为既有 `r5 B1 监听不过` 环境不可构造用例，与本轮改动无关。定向三件套 `946-meta-attr-lexer.test.mjs`、`946-debt11-production-baseurl.test.mjs`、`946-profile-homepage.test.mjs` 为 28/28 通过。

## 账目与结构

- `artifacts/B12/fill.json` 与 `artifacts/B12/rule-table.md` 的 835、920、946 行逐项比较 `loc`／`plan`／`ev`／`status`，全部 `MATCH`；946 的 `loc` 为 `src/server/account-health/page-identity.js:21-205`，两载体一致，均为 `已实现`。
- 锚点 `page-identity.js:21`（`ASCII_WHITESPACE`）至 `:205`（`confirmHomepageIdentity` 结束）均在文件范围内；`src/server/main.js=19763 B`、`page-identity.js=7383 B`，均低于 20000 B。
- 新实现无 `extends`、无新增 `@state-holder`、无模块级可变状态；`ASCII_WHITESPACE` 与 `RAW_TEXT_ELEMENTS` 均为只读常量。标签/属性词法只在 `readTag`，原始文本边界只在 `skipRawText`，文档状态推进只在 `metaAttributes`，`hasProfileStructure` 不再重复边界判定。
- 未发现旧正则分支残留或第二套 meta 解析；`rg "preload-data|metaAttributes|readTag|skipRawText" src` 仅命中本模块。

B12_M6_FIRST_R11_END: closed=1/1 fail=0 warn=0
