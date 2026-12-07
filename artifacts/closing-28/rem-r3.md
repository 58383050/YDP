# CLOSING-28 整改 r3 — C28-05 HTML 词法闭合

- 批次：`B02`；seq：`1098`
- 依据：`artifacts/closing-28/first-review-r3.md`（`CLOSING28_FIRST_R3: FAIL`，仅 C28-05 未闭合）
- 基线：`git HEAD = 92214ece13802eb25fad7ebfe6f5383300ab1670`（工作树改动未提交）
- 交付：`src/server/platform/artist-record-links.js`（重写外链提取）；`tests/unit/platform/1098-artist-record-links.test.mjs`（新增，11 条纯函数用例）；`tests/integration/identity/1098-c28-link-arbitration.test.mjs`（+3 条集成回归）；本报告
- 顺序：用例（红）→ 实现（绿）→ 邻域与全量门禁

---

## 1. C28-05 · 根因与改法

### 1.1 根因（r3 review §3）

r2 只把 `href` 的边界从 `\b` 收成 `(?:^|\s)`，匹配对象仍是**整段 HTML 字符串**。因此：
HTML 注释内的锚点、其它属性的值（如 `title="see href='…'"`）、`<script>`/`<style>` 内容、
转义代码块（`&lt;a href=…&gt;`）中的 `href=` 都被当作外链，经 `pixivClues` →
`verifyPixivAccount` 进入强证据并自动绑定 P。

### 1.2 改法：一次性改为标签/属性扫描（不再对整段 HTML 跑正则）

`src/server/platform/artist-record-links.js`：

- `:34-64` `readStartTag`：按 HTML Standard §13.2.5 的 tag-name / before-attribute-name /
  attribute-value 状态读取**一个真实开始标签**；属性名在 `\t \n \f \r 空格 / > =` 处终止，
  属性值支持 `"`、`'` 与无引号；同名属性只取第一个 `href`（`:61`）。
- `:78-117` `externalLinksOfHtml`：扫描器只在真实开始标签处取属性，其余按词法跳过：
  - `<!-- … -->`：`:85-89`；`<![CDATA[ … ]]>`：`:90-94`；
  - `<!doctype …>` / `<?…>`：`:95-100`；结束标签：`:101-105`；
  - `<` 后非 ASCII 字母（普通文本的小于号）：`:106`；
  - 只有 `tag.name === 'a'` 且存在 `href` 才进入 `addHref`：`:107-109`；
  - `script/style/textarea/title/xmp/iframe/noembed/noframes/plaintext` 的内容按 raw text
    整段跳过，`plaintext` 之后不再解析：`:110-114`。
- `:66-76` `addHref`：只接受绝对 `http(s)`；拒绝带凭据 URL；畸形百分号不取；`new URL`
  失败不取（沿用 r2 的证据口径，并补上畸形百分号）。

`HREF` 整段正则已删除；模块内不存在第二套外链提取。

### 1.3 [选择]（原件未写，须标）

1. **只认 `<a>` 开始标签**（本派单第 1 条原文「真实 `<a>` 元素节点的 `href` 属性」）。
   review §3.4 写的是「真实标签上的 `href`」，比派单更宽。理由：两个生产消费方
   （Y `/artist/show/:id`、D `/wiki_pages/:name` 与 `/artists/:id`）的艺术家外链只出现在锚点；
   `<link>`、`<area>` 等不是身份证据。替代方案：接受任意真实开始标签的 `href`，
   会引入 `<link rel=stylesheet>` 一类噪声。若日后需要放宽，只改 `:109` 一处判断。
2. **畸形百分号不取**（`%` 后不是两位十六进制）。理由：代码既有口径是「malformed hrefs
   are not identity evidence」，而 `new URL` 对 `%zz` 不抛错；r1 W-01 要求该过滤有运行证据。
   替代方案：交给 `URL` 原样保留，会把 `users/610%zz` 当作证据。

---

## 2. 红 → 绿

| 阶段 | 命令 | 实际输出 | 日志 |
|---|---|---|---|
| 红（纯函数） | `node --test --test-concurrency=1 tests/unit/platform/1098-artist-record-links.test.mjs` | `tests 11 / pass 3 / fail 8`，均为业务断言 `ERR_ASSERTION`（注释/属性值/转义/raw text/首 href/畸形百分号等） | `artifacts/closing-28/rem-r3-red-unit.log` |
| 红（集成） | `node --test --test-concurrency=1 tests/integration/identity/1098-c28-link-arbitration.test.mjs` | `tests 9 / pass 6 / fail 3`；实际 `accounts=[["P","610","auto"],["Y","710","auto"]]`，期望仅 `Y/710`（与 review §3.2 复现一致） | `artifacts/closing-28/rem-r3-red-integration.log` |
| 绿（纯函数） | 同上 | `tests 11 / pass 11 / fail 0`，退出 0 | `artifacts/closing-28/rem-r3-green-unit.log` |
| 绿（集成） | 同上 | `tests 9 / pass 9 / fail 0`，退出 0；既有 `data-href` 用例仍绿 | `artifacts/closing-28/rem-r3-green-integration.log` |

### 2.1 纯函数用例（`tests/unit/platform/1098-artist-record-links.test.mjs`）

| 行 | 用例 | 覆盖 |
|---|---|---|
| `:8` | a real anchor href is an external link | 双引号、单引号、无引号、大小写标签 |
| `:14` | only the first href of one start tag is read | 同一标签重复 `href` |
| `:18` | prefixed attribute names are not hrefs | `data-href`、`x-href` |
| `:24` | an anchor inside an HTML comment is not a link | `<!-- … -->`，注释后真实锚点仍取 |
| `:29` | href text inside another attribute value is not a link | `title=`、`data-note=`、`alt=` 内的 `href=` |
| `:35` | escaped markup is text, not a link | `&lt;a href=…&gt;` 与双重转义 |
| `:40` | raw text element content is not parsed as markup | `script`/`style`/`title`/`textarea` |
| `:47` | a closing tag and a bare less-than are not start tags | `</a href=…>`、文本 `<` |
| `:52` | non-http hrefs are not identity evidence | 相对、协议相对、`mailto`、`ftp`、`javascript:` |
| `:60` | credentials and malformed hrefs are not identity evidence | `user:pass@`、`%zz`、空格主机、无主机 |
| `:67` | entities in a real href are decoded and duplicates collapse | `&amp;` 解码、重复 URL 去重 |

### 2.2 集成回归（`tests/integration/identity/1098-c28-link-arbitration.test.mjs`）

- `:148` `assertNoPixivBindingFromWiki`：真实夹具 + 生产 `fetchArtistLinks` + 生产启动发现；
  断言 `accounts=[["Y","710","auto"]]`、候选为空、未请求 `/ajax/user/610?full=1`。
- `:162` HTML 注释内的锚点不绑定 P。
- `:169` 其它属性值里的 `href=` 不绑定 P。
- `:176` 转义代码块不绑定 P。
- `:134` 既有 `data-href` 用例保持绿态（r2 的唯一绿例未回退）。

---

## 3. 邻域回归

| 命令 | 实际输出 | 日志 |
|---|---|---|
| `node --test --test-concurrency=1 "tests/integration/identity/*.test.mjs" tests/unit/platform/1098-artist-record-links.test.mjs` | `tests 82 / pass 82 / fail 0`，退出 0 | `artifacts/closing-28/rem-r3-green-identity.log` |
| `node --test --test-concurrency=1 "tests/integration/platform/1098-*.test.mjs" tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js` | `tests 41 / pass 41 / fail 0`，退出 0 | `artifacts/closing-28/rem-r3-green-platform.log` |

直接消费方 `yandere.js:157`、`danbooru.js:137,145` 的调用面未变（仍是
`externalLinksOfHtml(page.body)` → 字符串数组），适配器与 `identity/artist-links.js` 无需改动。

---

## 4. 门禁（本人实跑）

| 命令 | 实际结果 |
|---|---|
| `node --test --test-concurrency=1`（首轮） | `tests 2798 / pass 2796 / fail 1 / skipped 1`；唯一失败为冻结快照 `artifacts/B03/snapshots/m01-closed/tests/integration/identity/routes.test.js:146` 的 `fetch failed / bad port`（恢复服务 `port: 0` 既有偶发，与本改动无 import 关系），该文件单独复跑 `9/9 pass`（`rem-r3-rerun-555.log`） |
| `node --test --test-concurrency=1`（复跑） | `tests 2798 / pass 2797 / fail 0 / cancelled 0 / skipped 1`，`FULL2_EXIT=0`，`duration_ms 785643.7643`（`artifacts/closing-28/rem-r3-full-test-r2.log`） |
| `src/`、`tests/` 代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`；最大代码文件 `tests/integration/waterfall/view.test.js = 19,926 B`；本次改动 `artist-record-links.js = 4,407 B`、新用例 `3,742 B`、集成用例 `9,985 B` |
| `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4），退出 0 |
| `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1980`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G 536`，退出 0 |
| `node tools/export-contract.mjs --seqs 1098 --out artifacts/closing-28/rem-r3-contract-snapshot.json` | `SNAPSHOT modules=486 seq=274/1 missing=0 state=28`，与 r2 快照同形 |

说明：新增用例数 14（11 纯函数 + 3 集成）与全量 2784 → 2798 的增量一致；跳过的 1 条与既有基线一致。

---

## 5. 最高要求第 2—5 项逐条表态

### 第 2 项 · 模块化

- **依赖接口不依赖实现**：HTML 词法只留在 `platform/artist-record-links.js`，导出面仍为
  `externalLinksOfHtml`、`recordUrlsOf`；适配器只经该导出取事实，未新增内部路径引用。
- **单一职责**：该模块的唯一问题是「从 Y/D 记录与页面取得外链事实」——`readStartTag` 只读一个
  开始标签，`addHref` 只做证据过滤，`externalLinksOfHtml` 只做 HTML→链接列表；移走「外链事实」
  则三个内部函数与两个导出一起失效。`recordUrlsOf` 属同一问题的 JSON 侧，未拆出第二套实现。
- **组合优先于继承**：改动文件无 `extends`（0 命中）。
- **状态纪律**：无模块级可变状态，无 `@state-holder`；快照 `state=28` 不变。
- **20 KB**：`artist-record-links.js = 4,407 B`，全仓 `CODE_COUNT=0`。

### 第 3 项 · 禁止补丁套补丁

- 外链提取只有一个权威实现（`externalLinksOfHtml`）；r2 的 `\s` 边界正则已整体删除，不是叠加。
- 未使用覆写、旁路或兼容层；`readStartTag` 是同一扫描器的内部步骤，不是旧行为分支。
- `misc-search/iqdb.js:12` 的锚点解析属 IQDB 结果解析（另一业务规则，且已限定 `<a>` 标签），
  不构成同一规则的第二个实现，本轮未动。

### 第 4 项 · 禁止给不存在的东西加判定、校验

- 未新增导出；`readStartTag`/`addHref`/`skipSpace`/`readName` 均为模块内部函数，无公开面。
- 删除的正是 review 指出的「给不存在的外链加判定」：注释、属性值、raw text、转义文本中的
  `href=` 不再产生证据。
- 无不可达分支：`plaintext` 提前结束、无引号属性值、首个 `href` 均有对应用例。
- 未对上层已保证的不变量重复校验：适配器已保证 `body` 为字符串，函数仍保留 `typeof` 空值
  短路（既有实现，非本轮新增）。

### 第 5 项 · 必须留下良好的修改空间

- 同一事实只有一种表示：外链事实只在 `externalLinksOfHtml` 的返回值；`pixivClues` 仍只解释
  URL，不重新解析 HTML。
- 改动收敛在单一职责文件；标签范围（`:109`）与百分号口径（`:11`、`:68`）各只有一个可改点，
  消费方无需跟随修改。
- 新增用例按词法类别分条，后续补一类输入只加一条用例，不牵动实现。

---

## 6. 未纳入

- review §6 的 W-02（`reconcileLinkCandidates` 未包事务）、W-03（跨轮 pending 合并的仓内用例）
  不在本派单范围，保持原判定。
- `misc-search/iqdb.js` 的锚点解析为另一规则，未改。
- 未改 UI、未改抓取执行链、未提交 git。

---

REM_R3: C28-05 CLOSED / GATE PASS
