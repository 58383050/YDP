B12_M6_SECOND_R5: PASS

# B12 M6 二审 r5

基线为 `artifacts/B12/review/B12-m6-r10-second.md`。按 `REVIEW.md` §4.2 复核 F-05、r11 Diff 及直接消费方。

| 编号 | 状态 | 实测结论 |
| --- | --- | --- |
| F-05 | **CLOSED** | 五个 NBSP 反例均为 `uncertain/not_normal_homepage`，画师查询 0 次，归档复查 `{checked:1,restored:0}`，账号保持 `disabled`。真实 `</script\t>` 和常见主页仍正常恢复。 |

## F-05 熔断重设计

`src/server/account-health/page-identity.js:21-150` 以 `ASCII_WHITESPACE` 统一定义 TAB、LF、FF、CR、SPACE。`readTag`（`:33-82`）按字符读取标签名、属性名和属性值，引号内 `>` 随属性值一起消费。`skipRawText`（`:86-102`）以同一个空白判定识别结束标签名边界，接受 `/` 和 `>`，随后调用 `readTag` 消费该结束标签。`metaAttributes`（`:108-146`）推进文档扫描，`preloadData`（`:148-153`）按属性值全等选择证据。旧的标签名、属性和结束标签正则均已移除。`:15-17` 的正则只用于 JSON 内容中的实体解码。

以 HTTP 200、可信 `/users/18026`、空身份头和匹配同一 UID 的画师 API 回应，分别经 `classifyObservation` 和 `createAccountHealthServices.reviewArchivedAccounts()` 回放。后者使用迁移后的临时 SQLite 库及库中预置的停用账号。Chrome `158.0.8127.88` 的 `DOMParser` 统计实际生成的 `meta[name="preload-data"]` 元素。表中的 `\u00a0` 和 `\t` 对应输入中的实际字符。

| 输入 | Chrome 真实 meta | 探活分类 | 归档画师查询 | 归档结果与终态 |
| --- | --- | --- | --- | --- |
| `</textarea\u00a0>` 后接原始文本内的 meta | 0 | `uncertain/not_normal_homepage` | 0 | `{checked:1,restored:0}`，`disabled` |
| `</script\u00a0>` 后接原始文本内的 meta | 0 | `uncertain/not_normal_homepage` | 0 | `{checked:1,restored:0}`，`disabled` |
| `<meta\u00a0name="preload-data" …>` | 0 | `uncertain/not_normal_homepage` | 0 | `{checked:1,restored:0}`，`disabled` |
| `<meta name\u00a0="preload-data" …>` | 0 | `uncertain/not_normal_homepage` | 0 | `{checked:1,restored:0}`，`disabled` |
| `<meta name=preload-data\u00a0x …>` | 0 | `uncertain/not_normal_homepage` | 0 | `{checked:1,restored:0}`，`disabled` |
| `</script\t>` 后接真实 meta | 1 | `success/same_account_homepage` | 1 | `{checked:1,restored:1}`，`active` |
| 常见主页，`head` 内含真实 meta | 1 | `success/same_account_homepage` | 1 | `{checked:1,restored:1}`，`active` |

定向证据位于 `tests/unit/b12/946-meta-attr-lexer.test.mjs:170,187,201`。将 r11 该用例文件放入 r10 临时镜像，运行 `node --test --test-concurrency=1 tests/unit/b12/946-meta-attr-lexer.test.mjs`。r10 实得 8 项、6 通过、2 失败、exit 1，两组 NBSP 反例都实得 `success/same_account_homepage`。r11 同一文件的 8 项均通过。

在 r11 临时镜像执行 `node --test --test-name-pattern='independent Chrome and archive' tests/unit/b12/_independent-r5-probe.mjs`，exit 0，21 个输入的 Chrome 结果与分类、查询次数、持久化状态全部一致。除表中七例，还覆盖三个旧伪结束标签、全角空格、垂直制表、其余四个 ASCII 空白、`/`、结束标签的引号内 `>`、注释、外层引号和大小写。

## Diff 与直接消费方

- 按字节对比 r10 二审镜像和 r11 候选。只有 `src/server/account-health/page-identity.js`（6234 → 7383 B）与 `tests/unit/b12/946-meta-attr-lexer.test.mjs`（7075 → 9660 B）发生变化。`package.json` 和 `vite.config.js` 字节一致。
- `page-identity.js:178-205` 的唯一导出 `confirmHomepageIdentity` 与 r10 字节一致，`hasProfileStructure` 的解析和 UID 比对也一致。该接口经 `probe-verdict.js:45-51` 消费，然后进入 `probe-runner.js:77,119-138` 的探活、归档复查。真实 `main.js` 默认 Pixiv 地址与归档正向恢复用例通过，账号健康域复跑通过。
- 模块只有「从主页响应确定账号身份证据」一个输出职责。唯一跨模块读取是 `page-identity.js:4` 的公开站点判定，取数沿用注入的 `fetchGet`。无新增导出、深引用或继承。两个模块级集合只有 `.has` 读点，标签属性 Map 和扫描位置归单次调用。归属快照中本模块的状态持有者为空，与代码一致。
- `readTag` 共用于起始标签和结束标签。字符类别、原始文本边界和主页身份判定各有一个实现。EOF 分支由未完成的标签或原始文本输入可达，辅助函数均有调用方。

## 独立运行与账目

| 命令或核对 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1 tests/unit/b12/946-meta-attr-lexer.test.mjs tests/unit/b12/946-debt11-production-baseurl.test.mjs 'tests/integration/account-health/*.test.js' 'tests/unit/account-health/*.test.js' tests/integration/b12/946-profile-homepage.test.mjs` | exit 0，150 项通过，0 失败，0 跳过 |
| `npm.cmd run build` | exit 0，`747 modules transformed`，20.75 秒 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，`zip_compared=true` |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，158 已实现 / 3 待依赖 / 1 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | exit 0，`SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| 按钩子后缀检查 `src/`、`tests/` 中 `Length -gt 20000` 的文件 | `CODE_COUNT=0`，`main.js=19763 B`，`page-identity.js=7383 B` |

`artifacts/B12/fill.json` 与 `artifacts/B12/rule-table.md` 对比 162 行、810 个字段，`different=0`。946 行位于 `fill.json:833-838` 和 `rule-table.md:129`，两边均指向 `src/server/account-health/page-identity.js:21-205`。行号有效，列出的用例文件均存在。

对 `src/`、`tests/`、`tools/` 按正斜杠相对路径排序，逐项拼接路径、NUL、单文件 SHA-256 原始字节和 LF。前后复算均为 `files=1392 totalBytes=6906200 fingerprint=28cbd76794b5ed0f7760083fef3d005a6e9b9af281a65e983dac39e52f5016c7`，工作区候选与验证镜像逐字节一致。构建、探针、SQLite 与归属快照输出位于临时目录。

B12_M6_SECOND_R5_END: closed=1/1 fail=0 warn=0
