# CLOSING-32 整改 r12（F-12）

对象：`artifacts/closing-32/review-r12.md` 的唯一阻断 **F-12**——D 站两种错误页误恢复、一种正常资料页未恢复，以及 P 站把 HTML 无法解码的 `&QuOt;` 当成有效主页证据。`BATCH=B03`，`SEQ=25`，基线 Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`，未执行 git 提交。

本轮写入：两个实现文件（`html-document.js`、`page-identity.js`）、三个用例文件、三行账目（seq 148/156/158 → G-CAND-155/163/165）、`rule-table.md`、验收矩阵、归属快照 `contract-snapshot-rem-r12.json`、`rows-update-r12.json`、`build-rows-update-r12.py`、复现/边界脚本与全部日志、本报告。

## 1 红态（修复前，可复现）

`review-r12.md` 的 4 个反例在修复前逐条复现，直接走分类入口 `classifyObservation`（D 站已保存主页、无平台身份头、HTTP 200；P 站回执本地注入），日志 `rem-r12-repro-before.log`：

| 样本 | 预期 | 修复前实际 |
| --- | --- | --- |
| `networkRequestNotice`：`Temporarily unavailable for requests from this network. Please try again later.` | 保持不确定 | **`success / same_account_homepage`** |
| `customCommissions`：正常资料写 `Temporarily unavailable for custom commissions.` | 恢复 | **`uncertain / not_normal_homepage`** |
| `legacySpace`：正文 `Access&nbsp denied` | 保持不确定 | **`success / same_account_homepage`** |
| `nonEntityMixedQuote`（P）：JSON 引号写成 `&QuOt;` | 不确定且 0 次查询 | **`success / same_account_homepage`，调用 `/ajax/user/18026?full=1`** |

合计 `bad=4/12`，退出 1。另三个对照（`networkRequestNoticeControl`、`customCommissionsControl`、`legacySpaceControl`）与合法大小写、自闭合 SVG、二次编码、未闭合 SVG 均为预期值。

同一批反例在真实 HTTP＋临时库的停用/探活链上由 `review-r12.md` 独立跑出（6 例中 3 例与预期相反），构成集成链的红态证据。

用例先红后绿：新增/更新的单测在实现修改前运行，`rem-r12-red-unit.log` 记录 3 个失败用例（`networkRequests` 实际 `success`、`legacySpace` 实际 `success`、`mixedQuote` 实际 `urlConfirmed:true`）。

## 2 根因（三族，逐条对原件义务）

原件 `G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1025–1046`（G-CAND-155、162–165）要求确认已保存的同一账号真实正常主页、排除错误与拦截页、证据不足保持不确定。

### 2.1 网络请求告示被当成接稿范围（`page-identity.js` 旧 `ARTIST_SCOPE`）

旧表把 `for requests?` 无条件算作账号主人的服务范围，丢掉了后面的 `from this network`。`Temporarily unavailable for requests from this network` 因此不进入 `PAGE_UNAVAILABLE`，被当作资料内容放行。审核 r12 第 1 行即此。

### 2.2 接稿范围缺修饰词

旧表只认 `for commissions?`，`for custom commissions` 不在表内；无主语告示分支命中，正常资料页被判不确定。审核 r12 第 3 行即此。两个对照（有无 `custom`）给出相反结论，说明判据落在文案枚举而非渲染语义上。

### 2.3 命名引用按小写折叠（P 站误放行）

旧 `decodeEntities` 用 `name.toLowerCase()` 查表，把 HTML 不识别的混合大小写名也解成字符。`&QuOt;` 因此变成 `"`，`meta-preload-data` 从无效 JSON 变成有效结构证据，`confirmHomepageIdentity` 认定真实主页并发出一次 UID 核实。HTML 的命名引用是精确大小写：`&QUOT;` 是引号，`&QuOt;` 原样渲染为字面文本。

### 2.4 命名引用要求分号（D 站漏拦）

旧模式要求 `;` 结尾。`Access&nbsp denied` 的 `&nbsp`（HTML 的历史写法，允许无分号）不被解码，正文保留 `&nbsp`，`access\s+denied` 匹配不到，拦截页被判恢复。Python 标准库 `html.unescape('Access&nbsp denied')` 得到 `'Access\xa0 denied'`，与带分号写法渲染一致。

### 2.5 同类：属性值里的历史写法

同一解码器也读 `meta` 的 `content` 属性。HTML 对属性值另有一条规则：历史写法后接字母数字或 `=` 时不解码（`&quotuser` 在属性里是字面文本）。不区分上下文会让属性里的 `&quotuser` 被解成引号，产生与 `&QuOt;` 同类的假结构证据。

## 3 改法

| 位置 | 改法 | 覆盖样本 |
| --- | --- | --- |
| `html-document.js:10-33` | 命名引用改为**精确大小写**查表：`quot`/`QUOT`、`nbsp`/`NonBreakingSpace`、`thinsp`/`ThinSpace` 等各自登记；`legacy` 标记区分可省分号的历史写法 | 2.3、2.4 |
| `html-document.js:39-50` | 最长匹配：带分号时精确名成立；缺分号时只有 `legacy` 成立；属性上下文里后接字母数字或 `=` 不解码 | 2.4、2.5 |
| `html-document.js:52-62` | 数字引用改为可带分号（`&#34;`/`&#34`）；非法码点原样保留；单次扫描 | 回归面 |
| `page-identity.js:27` | `meta` 的 `content` 按属性上下文解码（`{ inAttribute: true }`） | 2.5 |
| `page-identity.js:90-92` | `ARTIST_SCOPE` 重写：`for [<修饰词>] commissions|requests|…`（覆盖 `for custom commissions`），名词后 `\b(?!\s+from\b)`——后接 `from …` 的请求来源补语说的是页面访问状态，不是接稿范围；`clients?\b`、`while I\b` 补词边界 | 2.1、2.2 |

三处都改在唯一权威实现点上：字符引用只有 `decodeEntities` 一处，接稿范围只有 `ARTIST_SCOPE` 一处；`probe-verdict.js`、`probe-runner.js` 一行未动，恢复仍只有一条链路。

## 4 用例（红 → 绿）

| 文件 | 用例 | 断言 |
| --- | --- | --- |
| `tests/unit/account-health/155-page-failure-notice.test.mjs:93` | `155/F-12 请求来源补语与自定义接稿范围的不可用告示` | `for requests from this network`（无主语/有主语/`from your IP`）→ 不确定；`for custom commissions`（无主语/`Currently`）与 `for commissions` → 恢复 |
| `tests/unit/account-health/155-page-failure-notice.test.mjs:116` | `155/F-12 无分号的历史命名空白引用与分号写法渲染相同` | `Access&nbsp denied`、`Access&nbsp; denied`、`Access&nbspdenied`、`Access&nbsp<span>denied</span>` 均 → 不确定 |
| `tests/unit/account-health/155-preload-data-entity-decoding.test.mjs:57` | `155/F-12 混合大小写的非实体名不构成主页结构证据` | `&QuOt;`（整段/仅值）→ `{urlConfirmed:false, reason:'not_normal_homepage'}` 且 0 次查询；属性里 `&quotuser` 同样不构成证据 |
| `tests/integration/b03/155-saved-homepage-maintenance.test.mjs:262` | `155/F-12 原因补语、网络请求告示与命名空白引用不误恢复，接稿范围不误停用` | 真实回环 HTTP＋临时库＋真实 `POST /api/accounts/<id>/action` 停用＋`runDueProbes()`，逐例断言 `verdict`、账号状态与 `nextDueAt`；新增 r12 六例，r11 六例保留 |

绿态：`rem-r12-green-unit.log` 44/44；`rem-r12-green-integration.log` 7/7；`rem-r12-repro-after.log` 12/12。

## 5 同类排查

- **数字引用**：改成精确大小写表后，绿态首跑暴露 `&#34;`/`&#160;` 被截成“字符＋分号”（数字分支未消费分号），同批修正为可带分号；`rem-r12-decoder.log` 逐项列出文本/属性两种上下文的解码结果。
- **属性值历史写法**：按 2.5 一并处理，`&quotuser` 在属性里不解码；文本上下文 `&nbspdenied` 仍按最长匹配解码（`rem-r12-decoder.log`）。
- **仓内其他解码器**：`src/server/platform/artist-record-links.js:13-18`、`src/server/misc-search/iqdb.js:13` 各自解码 `href`/URL 片段，属画师记录与检索的证据链，不在主页恢复判定链上；其大小写折叠只会改变 URL 字面量，不会把非绝对 URL 变成有效链接（接受与否不变）。本轮不改，也不新增跨域依赖。
- **未建模引用**：`&notit;` 一类不在表内的名字保持字面（子集表，方向 fail-closed，不产生结构证据）。

## 6 门禁（独立实测）

| 指令或范围 | 结果 |
| --- | --- |
| `node --test tests/unit/account-health/155-page-failure-notice.test.mjs …155-preload-data-entity-decoding… …155-normal-homepage-structure…` | 44 例 / 44 通过 / 0 失败，退出 0（`rem-r12-green-unit.log`） |
| `node --test tests/integration/b03/155-saved-homepage-maintenance.test.mjs` | 7 例 / 7 通过 / 0 失败，退出 0（`rem-r12-green-integration.log`） |
| B03＋账号健康＋946⑤/946 资料页/835/831 直接消费方 | 84 个文件，425 例 / 425 通过 / 0 失败，退出 0，40.5 s（`rem-r12-consumers.log`；进程内移除 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`） |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`，151 已实现／30 未实现／15 待依赖 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按 Git 钩子后缀核 `>20000 B` | `CODE_COUNT=0`；本轮文件 `html-document.js` 15382 B、`page-identity.js` 8462 B、`155-page-failure-notice.test.mjs` 12426 B、`155-preload-data-entity-decoding.test.mjs` 4285 B、`155-saved-homepage-maintenance.test.mjs` 18679 B |
| 归属快照 `node tools/export-contract.mjs` | 521 个模块 / 31 个状态持有者（与 r11 同） |
| 全仓 `node --test --test-concurrency=1` | 退出 0，实得 tests 3278 / pass 3277 / fail 0 / cancelled 0 / skipped 1，耗时 740551 ms（`rem-r12-full-test.log`）。唯一跳过项为 `r5 B1 监听不过`：候选口 7911–7918 被本机代理内核占用，按监听核验不可构造（`rem-r12-full-test.log:1321`）。首跑在未含 `rg` 的 PATH 下，`artifacts/B06/m1/occupancy-zero-reader.test.mjs` 因 `execFileSync('rg')` 找不到命令失败（`rem-r12-full-test-norg.log`，tests 3278 / pass 3276 / fail 1）；把 `C:\Users\24964\.cache\codeartsdoer\bin`（rg 14.1.1）加入 PATH 后该用例单独通过，全量复跑 0 失败。 |

全仓命令用 Node v24.21.0、rg 14.1.1，测试进程内移除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`；未传跳过参数。

## 7 五项自证

| 判据 | 本轮事实 | 结论 |
| --- | --- | --- |
| **1 · 功能完整** | F-12 的 4 个反例逐条有红→绿用例：D 站两种错误页不误恢复、正常资料页恢复、P 站 `&QuOt;` 不构成证据且 0 次查询；seq 148/156/158 的实现位置、验收计划、实际证据、状态三载体同步更新 | 满足 |
| **2 · 模块化** | 依赖方向不变：`html-document.js`（无 import）← `page-identity.js` ← `probe-verdict.js`；未新增导出（`decodeEntities` 只加一个有生产调用方的 `inAttribute` 选项）；无 `extends`；查表在模块初始化时构建、之后无写入，无新增模块级可变状态；单一职责：字符引用只归 `html-document`，接稿范围只归 `page-identity` | 满足 |
| **3 · 禁止补丁套补丁** | 小写折叠表被**替换**为精确大小写表，不是在其上加例外；`ARTIST_SCOPE` 整条重写（修饰词＋`from` 排除），不是在旧表后追加白名单；恢复链 `probe-verdict`/`probe-runner` 未动 | 满足 |
| **4 · 禁止给不存在的东西加判定** | 未新增公开面；`inAttribute` 有唯一生产调用方（`page-identity.js:27`）；无不可达分支（`legacy`/非 `legacy`、文本/属性、带/不带分号均有用例）；没有为“以后可能”写回退 | 满足 |
| **5 · 修改空间** | 字符引用只改 `NAMED_REFERENCES`＋`namedReference`，接稿范围只改 `ARTIST_SCOPE`；P/D 两条路径共用同一解码器；两个实现文件 15.4 KB／8.5 KB，留 4.6 KB／11.5 KB 余量 | 满足 |

## 8 边界与未做

- 未执行 git 提交（按派单要求）。
- `&notit;` 等未建模命名引用保持字面：表是 HTML 命名引用的子集，只覆盖本项目判据用到的字符；不认识的引用不解码，方向 fail-closed。
- 属性值规则只对 `meta` 的 `content` 生效；`href` 等属性不由本解码器读取。

## 9 判定

F-12 的 D 站三例（两误恢复、一漏恢复）与 P 站误放行已由红转绿，同类（数字引用分号、属性值历史写法）一并处理。门禁全绿，五项同时成立。等待独立审核。

CLOSING32_REMEDIATION_R12: DONE
