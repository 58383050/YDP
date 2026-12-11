# CLOSING-32 整改 r13（仅 F-12）

## 候选与范围

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r13.md`，只处理其 **F-12** 的三个反例与同族问题。判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」），本报告末尾逐条表态。未执行 git 提交；本轮只写入本报告、`rows-update-r13.json`、`build-rows-update-r13.py`、`contract-snapshot-rem-r13.json`、实现与测试、`rem-r13-*.log` 与 `_repro-*` 复跑脚本，以及 `_tools/`（临时 ripgrep，见「全仓首轮失败与处置」）。

## F-12 的三个反例与根因

整改前按 `review-r13.md` §「保存主页的真实停用链」的原样脚本逐例复现：3 个对照通过，3 个反例与期望相反（`artifacts/closing-32/rem-r13-red-integration.log`）。

| 独立样本 | 期望 | 整改前实际 | 根因 |
| --- | --- | --- | --- |
| `apiRequestsNotice`：`Temporarily unavailable for API requests. Please try again later.` | 保持停用并复检 | `success / active / 0` | `ARTIST_SCOPE` 把 `for API requests` 当成「修饰词＋接稿名词」；`requests` 的接稿读法无条件成立，接口读法从未被辨认 |
| `illustrationCommissions`：`Temporarily unavailable for custom illustration commissions.` | 恢复 | `uncertain / disabled / 1703196800000` | 同一个表达式只容一个修饰词，`custom illustration` 超出后整条接稿范围失配，资料说明被当成页面不可用 |
| `namedTab`：正文 `Access&Tab;denied` | 保持停用并复检 | `success / active / 0` | `NAMED_REFERENCES` 缺标准项 `Tab`（U+0009），字符引用原样留在文本里，`access\s+denied` 的词边界不成立 |

三个反例沿同一条链：`page-identity.js` 判定 → `probe-verdict.js` 输出 `success` → `probe-runner.js` 恢复账号并清掉复检；反方向则把正常资料页判成 `not_normal_homepage`。

## 修复

**`src/server/account-health/page-identity.js`（页面告示判定的唯一实现点）**

- `:86-91` `DOCUMENT_UNAVAILABLE`：主语是当前文档的一族，行为不变（子句边界、限定词与名词相邻、32 字符跨度）。
- `:95` `SUBJECTLESS_UNAVAILABLE`：无主语告示只定位 `Temporarily/Currently unavailable` 与其后到子句末的补语；补语归属由 `isArtistScope` 判，取代原先写在正则负向前瞻里的单修饰词表达式。
- `:102-106` `ARTIST_SCOPE`：接稿范围的修饰词改为**不限个数**（`for custom illustration commissions` 成立），保留 `for [<修饰词>…] commissions|requests|work|hire|orders|trades`、`to [new] clients`、`while I …` 三种形态；`for …` 的第三捕获组是名词后的补语。
- `:115-127` 接口名辨认：`INTERFACE_WORDS` 收常见小写写法（`api`、`http`、`rest`、`network`…），`isInterfaceName` 另认两字母以上的全大写缩写（`API`、`HTTP`、`gRPC`）；`ARTWORK_ACRONYMS`（`NSFW`/`SFW`/`YCH`）说的是接稿口径，不算接口名。
- `:129-137` `isArtistScope`：`to [new] clients` / `while I …` 只可能是账号主人的服务；其余名词里只有 `requests` 存在「接稿请求 / 站点接口请求」的歧义，两种站点读法判为非接稿范围——① 修饰词是接口名（`for API requests`、`for gRPC requests`）；② 名词后接去向/来源介词 `to|from|via|over|through`（`for requests to the API`、`for requests from this network`）。`commissions`、`work`、`hire`、`orders`、`trades`、`clients` 不受此限，避免把 `for NSFW commissions`、`for watercolor commissions`、`for commissions from new clients` 一类资料说明误停用。
- `:142-149` `pageUnavailable`：主语族与无主语族合并为一处判定；同一句多处告示时只要有一处描述当前文档即成立；全局正则每次新建（`g` 正则带 `lastIndex`，不在模块级复用，无隐藏状态）。
- `:162-173` `isNormalHomepage`：改用 `pageUnavailable`，其余身份判据未动。

**`src/server/account-health/html-document.js`（字符引用解码的唯一实现点）**

- `:22` `Tab`（U+0009）、`:23` `NewLine`（U+000A）、`:37` `ThickSpace`（U+205F U+200A，两码点）。三者按标准都渲染成空白，`\s` 同样成立；补齐后 `Access&Tab;denied` 与 `Access&#9;denied` 渲染一致、判定一致。
- 空白族的完整性核对：用 Python `html.entities.html5` 枚举「渲染结果全为空白」的命名引用，共 17 项（含不带分号的 `&nbsp`），与本表逐项对照，无缺项。`&Tab`（无分号）与 `&Table;` 不是引用，Python 实测原样保留，本表同样不解码。

`decodeEntities` 仍是唯一解码实现（新增项只进查表）；告示判定仍只在 `pageUnavailable` 一处。未新增模块级可变状态、未新增继承、未新增导出。

### [选择] 接口名的辨认方式

原件只要求「排除错误/拦截页，无法确定时保持不确定」，没有规定文案词表。本轮取「接口名限定 → 站点告示」这一读法，理由与替代方案：

- 修饰词为接口/协议/基础设施名（`API`、`HTTP`、`gRPC`、`network`…）时，`for … requests` 说的是站点对外提供的接口，不是账号主人的接稿范围；`requests` 后接去向/来源介词时同理。
- 替代方案 A：把所有 `for … requests` 都当资料内容——`review-r13.md` 已判为误恢复，不取。
- 替代方案 B：辨认不出的补语一律当页面告示——会把 `for watercolor commissions`、`for Patreon commissions` 一类资料说明误停用，不取。
- 替代方案 C：只认小写协议名、不认缩写——`gRPC`/`SOAP` 一类写法会漏判为资料内容（误恢复方向），故保留缩写识别，并用 `ARTWORK_ACRONYMS` 把 `NSFW`/`SFW`/`YCH` 这类内容缩写排除在外。
- 内容缩写表不含 `R18` 字样：`tests/unit/platform/m7-negatives.test.js:72`（599）在 `src/server`、`src/web` 的代码面（剥注释）否定 `r18` 等词，首轮全仓运行即在该处报 1 处命中；`R18`/`R-18` 只有一个大写字母，本就不触发缩写规则，删去该表项不影响判定（本轮已改并复跑 599 用例 8/8 通过）。
- 残留边界：完全未收录、又非缩写的接口名（例如自造词）会落回接稿范围；这类补语在真实页面不可辨认，按 `AGENTS.md`「不解析散文」不为此扩表。

## 用例（红 → 绿）

先写用例并取红态，再改实现：

- `tests/unit/account-health/155-page-failure-notice.test.mjs:210` `155/F-12 接口请求告示不判恢复，多修饰词接稿范围与命名空白引用`：11 个告示样本（`for API requests` 无主语/有主语、`for HTTP requests`、小写 `for api requests`、`for gRPC requests`、`for requests to the API`、`for network requests`、`&Tab;`、`&NewLine;`、`&ThickSpace;`、`&#9;` 对照）必须 `uncertain / not_normal_homepage`；5 个资料样本（多修饰词接稿说明及其带逗号子句、`for requests`、`to new clients`、`for NSFW requests`）必须 `success`。
- `tests/integration/b03/155-homepage-notice-vocabulary.test.mjs:27` `155/F-12 接口请求告示与命名制表符不误恢复，多修饰词接稿说明不误停用`：8 个样本（审核 r13 表 6 例 + `requests to the API` + `NSFW requests`），真实停用路由 + 回环 HTTP + 临时库，每例独立夹具、推进 30 天、`runDueProbes()`；断言 verdict、账号状态与 `nextDueAt` 三者一致（恢复＝`active`/`nextDueAt=0`，保持停用＝`disabled`/继续复检）。
  该文件按功能边界单列（告示词表），不追加进已 18679 B 的 `155-saved-homepage-maintenance.test.mjs`：后者加上这批样本会越过 20000 B，属**编码前预拆**，不是事后拆分。

红态（实现改动前实跑，退出 1）：`artifacts/closing-32/rem-r13-red-unit.log`（`AssertionError: apiRequests`，`actual: 'success'`）、`artifacts/closing-32/rem-r13-red-integration.log`（`AssertionError: apiRequestsNotice`）。

绿态：两个文件 `tests 12 / pass 12 / fail 0`；`review-r13.md` 原样脚本 6/6 退出 0（`rem-r13-repro-r13.log`），逐例输出 `uncertain disabled 1703196800000` ×4 与 `success active 0` ×2。

## 同类排查

- **接口/接稿歧义矩阵**（`_repro-r13-matrix.mjs` → `rem-r13-matrix.log`）：31 例，`BAD=0`。资料侧含 `for commissions`、`for requests`、`for custom commissions`、`for custom illustration commissions`、`for Patreon commissions`、`for NSFW commissions`、`for NSFW requests`、`for watercolor commissions`、`for commissions from new clients`、`to new clients`、`while I …`、`I am …`、`My commission page is …`；告示侧含 `API`/`api`/`HTTP`/`gRPC`/`network`/`requests to the API`/`requests from this network`/无主语/当前文档主语/原因/时段/`while we …` 与四种空白写法。
- **空白字符引用**：Python 标准库全表核对 17 项，无缺项（见上）。
- **前两轮反例原样复跑**（代码再改后重跑）：`review-r12.md` D 站 6/6、P 站 6/6；`review-r13.md` P 站 8 例全通过（`rem-r13-repro-r12-1.log`、`rem-r13-repro-r12-2.log`、`rem-r13-repro-p.log`），四段脚本退出 0。
- **直接消费方**：`tests/unit/account-health`、`tests/integration/b03`、`tests/unit/b12/946-*.test.mjs` 共 68 个文件 `tests 366 / pass 366 / fail 0`（`rem-r13-consumers.log`）。

## 账目、归属与锚点

- 生成器 `build-rows-update-r13.py` → `rows-update-r13.json`（seq 148/156/158，即 G-CAND-155/163/165），经 `apply-rows.py` 同时写回 `artifacts/B03/fill.json` 与 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，再由 `node tools/export-batch-table.mjs B03` 再生 `artifacts/B03/rule-table.md`。三载体的实现位置、验收计划、实际证据、状态逐行 3/3 一致（脚本核对：三行 loc 均含 `page-identity.js:162-173`、`html-document.js:5-67`、`for requests to the API`，plan 含同一判据，ev 均含 r13 证据）。
- 锚点随实现移动：`page-identity.js:116-127` → `:162-173`；`html-document.js:10-62` → `:5-67`、`:116-139` → `:156-182`、`:225-289` → `:264-332`。状态仍为「已实现」，未改判。
- 归属快照 `contract-snapshot-rem-r13.json`：`modules=521`、`state=31`，与 r12 相同；`seqNeed`/`seqHave`/`seqMissing`（124、125）与 r12 逐项相同。`page-identity.js` 导出仍为 `isNormalHomepage`/`confirmHomepageIdentity`，`html-document.js` 仍为 `decodeEntities`/`documentElements`；依赖边仍只有 `probe-verdict.js → page-identity.js → html-document.js` 与 `pixiv-user-verdict.js`。体积：`page-identity.js` 10888 B、`html-document.js` 15776 B。

## 全仓首轮失败与处置

首轮 `node --test --test-concurrency=1` 得 `tests 3280 / pass 3276 / fail 3`（`rem-r13-full-test.log` 现为末轮全绿日志，首轮日志已被末轮覆盖，明细如下）：

1. **真回归（已修）**：`599 (1)(2)：无 R18/成人过滤开关与分流入口` 在 `src/server/account-health/page-identity.js` 报 1 处命中。根因是本轮首版把 `r18` 写进了内容缩写表，而该用例在 `src/server`、`src/web` 的代码面（剥注释）否定 `r18` 等词——`599` 是既有否定型规则，本轮实现必须让路。改法：内容缩写表只留 `NSFW`/`SFW`/`YCH`；`R18`/`R-18` 只有一个大写字母，本就不触发缩写规则，删去不影响判定。复跑该用例 8/8 通过。
2. **环境（rg 缺失）**：`B06-01 / occupancy` 以 `spawnSync rg ENOENT` 失败——本 shell 的 PATH 无 `rg`（`where rg` 退出 1，全盘常见位置无 `rg.exe`）。该用例按设计调用 `rg` 搜索 `src`、`tests`。处置：把 ripgrep 15.0.0 装到 `artifacts/closing-32/_tools/`（仓内临时目录，不改全局环境），末轮全仓运行时前置该目录到 PATH。
3. **环境（端口偶发）**：`artifacts/B03/snapshots/m01-closed/tests/integration/identity/routes.test.js` 的 `555 PATCH …` 以 `bad port` 失败。该文件是冻结快照副本，单文件复跑 9/9 通过；失败来自临时端口落到 undici 的禁用端口表，属偶发，与本轮改动无关（同一文件在 r12 全仓日志中通过）。

## 门禁

| 指令或范围 | 实际结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 条，已判定 196） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| 代码后缀文件 `>20000 B` 计数 | `CODE_COUNT=0` |
| `node --test --test-concurrency=1`（全仓） | 退出 0，`tests 3280 / pass 3279 / fail 0 / cancelled 0 / skipped 1`，765619 ms；PATH 前置 ripgrep 15.0.0（见上节） |
| 定向：68 个直接消费方文件 | `tests 366 / pass 366 / fail 0 / skipped 0`，退出 0 |

全仓运行在测试进程内清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`（实测未清空时 `946⑤ 默认生产配置…` 一项会经本地代理外发而失败，与本轮改动无关；清空后该项 19/19 通过）。唯一跳过项是 `r5 B1 监听不过`（全部候选口被外部占用，环境不可构造），与 r12 相同。

## 五项判据逐条表态

1. **功能完整**：F-12 的三个反例均已修复并有可运行证据——单元用例名 `155/F-12 接口请求告示不判恢复，多修饰词接稿范围与命名空白引用`、集成用例名 `155/F-12 接口请求告示与命名制表符不误恢复，多修饰词接稿说明不误停用`，加 `review-r13.md` 原样脚本 6/6 与 31 例矩阵。seq 148/156/158 的账目证据同步再生，未新增未覆盖 seq。勾选表逐行终态按「收口判据」第二段统一执行，本轮不据此改判。
2. **模块化**：四子条逐条自证——① 依赖接口不依赖实现：`page-identity.js` 只经 `html-document.js` 的导出函数取记录（`attrs`/`text`/`hidden`/`chrome`），未深引用内部路径或字段；② 单一职责：`html-document.js` 的输出全部是 HTML 输入的文本解码值或元素记录，`page-identity.js` 的输出全部是账号主页证据，移走各自问题则其全部输出一起失效；③ 组合优先于继承：未新增 `extends`，复用仍是函数注入；④ 状态纪律：未新增模块级可变状态，全局正则每次新建、查表初始化后只读，快照 31 个状态持有者与 r12 相同。单文件上限：`CODE_COUNT=0`，两个被改文件 10888 B / 15776 B。
3. **禁止补丁套补丁**：同一规则仍各只有一处权威实现——字符引用解码只在 `decodeEntities`（新增项进同一张表，未另写解码器），页面告示判定只在 `pageUnavailable`（未在 `isNormalHomepage` 里另加旁路判定，旧的 `PAGE_UNAVAILABLE` 已删除而非保留）。没有覆写、兼容层或后置迁移。
4. **禁止给不存在的东西加判定、校验**：未放无调用方的公开面（未新增导出）；未重复校验上层已保证的不变量（URL/平台/UID 仍由 `probe-verdict.js` 核实，本模块不重复解析）；未写不可达分支（`to clients`/`while I` 与 `for …` 两分支各由捕获组区分，均有用例覆盖）；未为「以后可能」写回退。
5. **必须留下良好的修改空间**：改动集中在两个函数的判定表达，`isNormalHomepage` 只换了一个谓词调用；新增概念各有单一入口（`INTERFACE_WORDS`、`ARTWORK_ACRONYMS`、`isInterfaceName`、`isArtistScope`、`REQUEST_ROUTE`），同一事实（哪些名字渲染成空白、哪些名字是接口名）各只表示一处；新增用例按功能边界落在既有告示用例文件与新的告示词表文件，不牵动其他批次。
