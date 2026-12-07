# CLOSING-28 一审 r4 — C28-05 闭合与门禁复核

- 批次：`B02`；seq：`1098`
- 对象：`artifacts/closing-28/first-review-r3.md`（`CLOSING28_FIRST_R3: FAIL`，唯一未闭合项 C28-05）、`artifacts/closing-28/rem-r3.md`、工作树未提交代码
- 基线：`git HEAD = 92214ece13802eb25fad7ebfe6f5383300ab1670`
- 候选：`src/` 8 改 + 2 新增（`artist-record-links.js` 本轮重写）、`tests/` 1 改 + 3 新增（本轮新增纯函数用例 11 条、集成回归 3 条）
- 范围：C28-05 的根因闭合（含 r3 §3.2 三个复现输入）、本轮 Diff 与直接消费方联动回归、定向与全量门禁、需求包核查、最高要求五项
- 结论：**PASS**（C28-05 根因闭合；其余 C28 项无回归）

---

## 1. 门禁独立复跑（本人实跑）

| 命令 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1 tests/unit/platform/1098-artist-record-links.test.mjs` | `tests 11 / pass 11 / fail 0`，`EXIT=0` |
| `node --test --test-concurrency=1 tests/integration/identity/1098-c28-link-arbitration.test.mjs` | `tests 9 / pass 9 / fail 0`，`EXIT=0` |
| `node --test --test-concurrency=1 "tests/integration/identity/1098-c28-link-arbitration.test.mjs" "tests/integration/identity/1098-batch-rename-y-name.test.mjs" "tests/integration/identity/1098-artist-links.test.mjs"` | `tests 22 / pass 22 / fail 0`，`EXIT=0`（r3 时为 19，本轮 +3 集成用例） |
| `node --test --test-concurrency=1 "tests/integration/identity/*.test.mjs" tests/unit/platform/1098-artist-record-links.test.mjs` | `tests 82 / pass 82 / fail 0`，`EXIT=0` |
| `node --test --test-concurrency=1 "tests/integration/platform/1098-*.test.mjs" tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js` | `tests 41 / pass 41 / fail 0`，`EXIT=0` |
| `node --test --test-concurrency=1`（全仓） | `tests 2798 / pass 2797 / fail 0 / cancelled 0 / skipped 1`，`FULL_EXIT=0`，`duration_ms 777148.4191`；唯一 skip 为既有环境跳过「r5 B1 监听不过……环境不可构造」 |
| `Get-ChildItem src,tests -Recurse -File`，8 类代码后缀筛 `Length -gt 20000` | `CODE_COUNT=0`；最大代码文件 `tests/integration/waterfall/view.test.js = 19,926 B`；`main.js = 19,921 B`；改动文件 `artist-record-links.js = 4,407 B`、新用例 `3,742 B`、集成用例 `9,985 B` |
| `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7`，`EXIT=0` |
| `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`EXIT=0` |
| `node tools/verify-batch-table.mjs B02` | 末行 `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4），`EXIT=0` |
| `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1980`，`EXIT=0` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G 536`，`module_G_coverage 536`，`EXIT=0` |
| `node tools/export-contract.mjs --seqs 1098 --out <tmp>` | `SNAPSHOT modules=486 seq=274/1 missing=0 state=28`；SHA256 与 `rem-r3-contract-snapshot.json` **逐字节一致**（`1BC4196F…BE390B6`） |

红态独立复现：本人以 r2 的整段正则实现（`/(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)')/gi`）临时替换被测模块后跑同一纯函数用例，得 `tests 11 / pass 4 / fail 7`，失败均为业务断言（注释、属性值、转义文本、raw text、无引号 href、首个 href、结束标签），证明用例非空转。r3 日志的 `pass 3 / fail 8` 多出的一条是当时的 `%zz` 畸形百分号未过滤，与本轮实现无关。

集成红态与 r3 §3.2 一致（`rem-r3-red-integration.log`）：三条新用例在旧实现下均为
`actual=[["P","610","auto"],["Y","710","auto"]]`、`expected=[["Y","710","auto"]]`，即注释/属性值/转义代码块中的 `href=` 仍会经强证据路径自动绑定 P/610。

---

## 2. C28-05 根因闭合

### 2.1 改法核对（读代码）

- **整段正则已删除**：`src/server/platform/artist-record-links.js` 内不再存在对整段 HTML 的 `href` 正则；唯一入口 `externalLinksOfHtml`（`:78-117`）按词法扫描。
- **标签/属性状态机**：`readStartTag`（`:34-64`）按 tag-name / before-attribute-name / attribute-value 状态读一个真实开始标签；属性名在 `\t \n \f \r 空格 / > =` 终止（`:7`），属性值支持 `"`、`'` 与无引号（`:48-60`），同名属性只取首个 `href`（`:61`）。
- **非标签内容按词法跳过**：`<!-- … -->`（`:85-89`）、`<![CDATA[ … ]]>`（`:90-94`）、`<!doctype>` / `<?…>`（`:95-100`）、结束标签（`:101-105`）、`<` 后非 ASCII 字母的普通文本（`:106`）。
- **只认真实 `<a>`**：`:107-109` 仅在 `tag.name === 'a'` 且存在 `href` 时调用 `addHref`；`<link>`、`<area>`、`<div href>` 均不取（`[选择]` 已在 rem-r3 §1.3 标注理由）。
- **raw text 元素整段跳过**：`script/style/textarea/title/xmp/iframe/noembed/noframes/plaintext`（`:8-10`、`:110-114`），`plaintext` 之后不再解析。
- **证据过滤**：`addHref`（`:66-76`）只接受绝对 `http(s)`、拒绝带凭据 URL、拒绝畸形百分号（`:11`、`:68`）、`new URL` 失败不取；实体在取值后解码（`:13-18`、`:67`），不会用实体改变属性边界。
- 消费链未改：`pixivClues`（`src/server/identity/artist-links.js:9`）仍只解释 URL；强证据只在 `startup-discovery.js:181-199` 生成，且 `parseHomepageUrl` 只认可信 Pixiv host（`src/server/platform/profile.js`），畸形链接即使漏出也无法变成身份。

### 2.2 用例覆盖（绿态）

纯函数 `tests/unit/platform/1098-artist-record-links.test.mjs` 11 条：真实锚点（`:8`）、首个 href（`:14`）、`data-href`/`x-href`（`:18`）、注释内锚点（`:24`）、其它属性值内 `href=`（`:29`）、转义代码块（`:35`）、raw text（`:40`）、结束标签与裸 `<`（`:47`）、非 http（`:52`）、凭据与畸形（`:60`，含 r1 W-01 的 `%zz`）、实体解码与去重（`:67`）。

集成 `tests/integration/identity/1098-c28-link-arbitration.test.mjs`：`data-href`（`:134`）、注释（`:162`）、属性值（`:169`）、转义代码块（`:176`）四条均断言 `accounts=[["Y","710","auto"]]`、候选为空、未请求 `/ajax/user/610?full=1`；与 r3 §3.2 的三个复现输入逐字一致。

### 2.3 正向路径未被打断

- 真实锚点仍产出证据：C28-02 用例（`:86`）的 wiki 页 `html('https://www.pixiv.net/users/611')` 仍生成 611 候选；C28-07（`:198`）仍自动绑定 P/610。
- `data-href` 用例（`:134`）保持绿态，r2 的唯一绿例未回退。

### 2.4 结论

r3 §3 指出的「正则在整段 HTML 上匹配」根因已消除：注释、属性值、转义代码块、raw text 中的 `href=` 均不再进入 `externalLinksOfHtml` 返回值，因而不会到达 `pixivClues` → `verifyPixivAccount` → 自动绑定。C28-05 **CLOSED**。

---

## 3. 对抗性探针（本人实跑，直接调纯函数）

| 输入 | 结果 |
|---|---|
| `<!--> <a href=…>`、`<!-- x --!> <a href=…>` | `[]`（见 W-01，保守漏取） |
| `<div href=…>`、`<area href=…>`、`<div data-href=…>` | `[]` |
| `<a href="">`、`<p>&#60;a href=…&#62;</p>` | `[]` |
| `<iframe srcdoc="<a href='…'>">` | `[]` |
| `<title>` / `<textarea>` / `<xmp>` / `<script>`（未闭合）/ `<plaintext>` 内锚点 | `[]` |
| `<div data-x=<a href=…>>`（无引号值） | `[]` |
| `<img alt="<a href='…'>" src=x>` | `[]` |
| `<div title='<!--'><a href=…>` | 取到真实锚点（与 HTML 解析一致） |
| `<a\nhref=…>`、`<a/href=…>`、`<a href = …>`、`<A HREF=…>` | 取到 |
| `<a title=">" href=…>`、`<!--x--><a href=…>` | 取到 |
| `<noscript><a href=…></noscript>` | 取到（见 O-01） |

结论：所有探针中，**没有任何非 `<a>` 来源产生链接**；偏差只出现在「保守漏取」（`<!-->`/`--!>`）与「noscript 内容按标记解析」两处，均不可能造成错误绑定。

---

## 4. 直接消费方联动回归

- 适配器调用面未变：`yandere.js:157`、`danbooru.js:137,145` 仍是 `externalLinksOfHtml(page.body)` → 字符串数组；`recordUrlsOf` 调用面未变。
- 导出面未增：模块仍只导出 `externalLinksOfHtml`、`recordUrlsOf`；`verify-readers` `keys=1980` PASS，无零读者键。
- 归属快照与 r3 逐字节一致（`modules=486 seq=274/1 missing=0 state=28`），本轮未新增模块边、`@state-holder` 或模块级可变状态；改动文件 `extends` 0 命中。
- 邻域：identity 82/82、platform 41/41、全量 2797/0 fail；C28-01/02/03/04/06/07 无回归（r3 已闭合，本轮仅动 HTML 词法与用例）。

---

## 5. 最高要求五项核对

1. **功能完整**：C28-05 有实现位置（`artist-record-links.js:34-117`）、11 条纯函数用例与 4 条集成用例、红态可复现（7/11 失败；集成 3 条 P/610 误绑）、绿态 0 fail；定向、邻域、全量与四支校验器、需求包核查全绿。**成立**。
2. **模块化**：HTML 词法只留在 `platform/artist-record-links.js`（4,407 B），适配器只经导出取事实，无深引用；单一职责为「从 Y/D 记录与页面取得外链事实」，移走该问题则 `readStartTag`/`addHref`/`externalLinksOfHtml` 一并失效；无 `extends`；无未登记状态；`CODE_COUNT=0`。**成立**。
3. **禁止补丁套补丁**：r2 的整段正则已整体删除，不是叠加；外链提取在身份链只有一个权威实现（`externalLinksOfHtml`）；`misc-search/iqdb.js` 的锚点解析属另一业务规则（相似检索），未混入身份证据。**成立**。
4. **禁止给不存在的东西加判定**：未新增导出或公开面；删除的正是「注释/属性值/转义文本中的 `href=` 被当作外链」这一不存在事实的判定；新增分支均有对应用例（无引号值、首个 href、raw text、裸 `<`、畸形百分号）；未对上层不变量重复校验（`typeof` 短路为既有实现）。**成立**。
5. **修改空间**：标签范围（`:109`）与百分号口径（`:11`、`:68`）各只有一个可改点；用例按词法类别分条，补一类输入只加一条用例；消费方无需跟随修改。**成立**。

---

## 6. WARNING / 观察

- **W-01（新）**：扫描器不识别 HTML5 的 `--!>` 注释结束与 `<!-->` 空注释，二者之后若紧跟真实锚点会被漏取（`<!--x--!><a href=…>` 返回 `[]`）。方向是**保守漏取**，不会产生错误证据；Y/D 页面不产出这两种形态。如主控要求完全对齐 HTML Standard，只需在 `:85-89` 补两个结束分支，非阻断。
- **W-02（延续）**：`reconcileLinkCandidates` 未包 `repo.transaction`（r3 W-02），自动绑定与候选状态更新是两次提交；未构造真实故障，维持 WARNING。
- **W-03（延续）**：C28-02 的跨轮「已有 pending 候选合并证据」仍只有 r3 临时 probe 证据，仓内无用例（r3 W-03）。
- **O-01**：`<noscript>` 内容按标记解析；脚本启用时浏览器不渲染该内容。仍需通过 `parseHomepageUrl` 与 `verifyPixivAccount` 双闸，实际不构成错误绑定。
- **O-02**：`decodeEntities` 先解 `&amp;` 再解 `&quot;`，`&amp;quot;` 会被二次解码；只影响查询串文本，不改变主机/路径判定。
- **O-03**：`MALFORMED_PERCENT` 拒绝任何裸 `%`（含合法查询串中的 `%`），为 r1 W-01 要求下的已标注 `[选择]`，已有用例。
- **O-04**：`startup-discovery.js = 17,079 B`，仍低于 20 KB 但接近上限；本轮未增长，后续整改应把 HTML 词法留在 `platform/artist-record-links.js`。
- **O-05**：`git status` 另含约 80 个 `artifacts/` PNG 改动（既有截图产物，非本轮代码候选）；提交时应只提交 `src/`、`tests/` 与本报告相关文件。

---

## 7. 结论

C28-05 的根因「整段 HTML 正则匹配」已由一次性标签/属性扫描替换，注释、属性值、转义代码块与 raw text 中的 `href=` 均不再进入强证据路径；真实 `<a>` 正向路径保持可用。定向 22/22、identity 82/82、platform 41/41、全量 2798（2797 pass / 0 fail / 1 既有 skip）、`CODE_COUNT=0`、四支校验器、需求包核查与归属快照均 PASS；最高要求五项同时成立。

CLOSING28_FIRST_R4: PASS
