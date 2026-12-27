# CLOSING-32 整改 r14（仅 F-12）

## 候选与范围

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r14.md`，只处理其 **F-12** 的三个反例与同族问题。判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」），本报告末尾逐条表态。未执行 git 提交。

本轮写入：`src/server/account-health/page-identity.js`（实现）、`tests/unit/account-health/155-notice-attribution.test.mjs`（新增用例）、`tests/integration/b03/155-homepage-notice-vocabulary.test.mjs`（扩用例）、三份账目（`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B03/rule-table.md`）、本报告、`rows-update-r14.json`、`build-rows-update-r14.py`、`contract-snapshot-rem-r14.json`、`rem-r14-*.log`、`_repro-r14.ps1`、`_repro-r14-matrix.mjs`。

## F-12 的三个反例与根因

整改前按 `review-r14.md` §「可运行复现」的原样脚本逐例复现：3 例与期望相反（`artifacts/closing-32/rem-r14-red-integration.log`），单文件复现同判（`artifacts/closing-32/scratch/probe-r14.mjs`）。

| 独立样本 | 期望 | 整改前实际 | 根因 |
| --- | --- | --- | --- |
| `artistRequestsFromNewClients`：`Temporarily unavailable for requests from new clients. Existing clients can still contact me.` | 恢复 | `uncertain / disabled / 1703196800000` | `REQUEST_ROUTE` 把 `requests` 后的任何 `to\|from\|via\|over\|through` 一律判成站点接口请求；`from new clients` 的来源是客户群，被当成 `from this network` 一类来源 |
| `artistPortraitRequestsUppercase`：`Temporarily unavailable for PORTRAIT requests.` | 恢复 | `uncertain / disabled / 1703196800000` | `isInterfaceName` 以「两字母以上大写」推断接口缩写，`PORTRAIT` 命中；同一句话只改大小写就改变主页判定 |
| `siteApiRequestsForWork`：`Temporarily unavailable for API requests for this work.` | 复检 | `success / active / 0` | `ARTIST_SCOPE` 的修饰词量词贪婪，吞掉 `API requests for this `，第 2 组捕获成 `work`；`work` 是服务名词，于是整句被判成接稿范围 |

三个反例同属一条链：`page-identity.js` 判定 → `probe-verdict.js` 输出 → `probe-runner.js` 恢复账号或保持停用。审核 r14 指出的三个支配因素——名词捕获位置、后接介词、字母大小写——正是本轮要拆掉的三处机制，而不是再补词表。

## 修复

**`src/server/account-health/page-identity.js:97-137`（页面告示归属的唯一实现点）**

归属改为「补语按词切分后整体判定」，只有两个输入：

- `:102-104` 定位与名词：`CLIENT_SCOPE`（`to [new] clients` / `while I …`）、`FOR_COMPLEMENT`（`for …` 补语）、`ARTIST_NOUN`（`commissions?|requests?|work|hire|orders?|trades?`）。
- `:106-116` `INTERFACE_WORDS`：站点接口/协议/基础设施名的闭集（`api`、`http`、`rest`、`graphql`、`grpc`、`network`、`proxy`、`server`、`endpoint`、`webhook`、`ip`…）。**按词形辨认，大小写不敏感**：不再用大写字母个数推断缩写。
- `:118-121` `wordsOf`：补语只保留字母/数字/连字符并统一小写（`gRPC`→`grpc`、`PORTRAIT`→`portrait`），无正则捕获组、无 `lastIndex` 状态。
- `:123-137` `isArtistScope`：① `to [new] clients`/`while I …` 只可能是账号主人的服务；② 补语里出现接口词 → 站点接口告示；③ 否则出现服务名词 → 接稿范围；④ 两者都没有（`due to high traffic`、`until January`、`for maintenance`）→ 站点告示。

删除的机制（不是保留后再绕过）：`ARTIST_SCOPE` 的整句捕获与修饰词量词、`REQUEST_ROUTE` 的介词归属、`isInterfaceName` 的大写字母计数、`ARTWORK_ACRONYMS` 的缩写排除表（词表大小写不敏感后不再需要）。`pageUnavailable`（`:142-149`）与 `isNormalHomepage`（`:162-173`）未改，后者行号不变，账目锚点不漂移。

### [选择] 归属方向与接口词表

原件只要求「排除错误/拦截页，无法确定时保持不确定」，没有规定文案词表。本轮取「接口词优先、服务名词其次、两者皆无按站点告示」：

- 接口/协议/基础设施名不会出现在接稿范围的描述里（`for custom illustration commissions`、`for NSFW requests`），一旦出现即说明告示说的是站点对外接口。该判断与大小写、名词位置、介词都无关。
- 替代方案 A：保留介词归属（`from …` 一律站点）——`review-r14.md` 已判为误停用，不取。
- 替代方案 B：保留大写字母计数认缩写——同一句话改大小写即改变判定，正是本轮反例，不取。
- 替代方案 C：把接口词表换成「去向/来源对象必须是客户群才算接稿」——需要重新引入介词与对象解析，且会把 `for requests for this work` 一类模糊说明推向站点，方向更严但机制更复杂；本轮不取，改为「接口词出现即站点」。
- 残留边界：既无接口词、也无服务名词的来源补语（例如 `requests from a bot`）会落回接稿范围。按 `AGENTS.md`「不解析散文」不为此扩表；`for requests for this work`（无接口名）保留 r13 的资料读法，不新增误停用方向。

## 用例（红 → 绿）

先写用例并取红态，再改实现。

- `tests/unit/account-health/155-notice-attribution.test.mjs:34` `155/F-12 接稿范围的来源与大小写不改变归属，接口请求后接作品补语仍是站点告示`：8 个资料样本（`for requests from new clients`/`from customers`/`from my patrons`/`requests and commissions`、`PORTRAIT`/`portrait`/`Portrait Requests`/全大写）必须 `success`；8 个告示样本（`for API requests for this work` 三种大小写、全大写 `API REQUESTS`、`requests from this network`/`from your IP`/`to our server`/`via the CDN`）必须 `uncertain / not_normal_homepage`。
  该文件按功能边界单列（告示归属），不追加进已 15038 B 的 `155-page-failure-notice.test.mjs`：后者加上这批样本会接近 20000 B，属**编码前预拆**，不是事后拆分。
- `tests/integration/b03/155-homepage-notice-vocabulary.test.mjs:30` `155/F-12 接口请求告示与命名制表符不误恢复，接稿来源与大小写不改变归属`：在 r13 的 8 例上补 `review-r14.md` 的 8 例（真实停用路由 + 回环 HTTP + 临时库，每例独立夹具、推进 30 天、`runDueProbes()`），断言 verdict、账号状态与 `nextDueAt` 三者一致。

红态（实现改动前实跑，退出 1）：`rem-r14-red-unit.log`（`AssertionError: requestsFromNewClients`，`actual: 'uncertain'`）、`rem-r14-red-integration.log`（`AssertionError: artistRequestsFromNewClients`，`actual: 'uncertain'`）。

绿态：上述两个用例加 `155-page-failure-notice.test.mjs` 的 11 例共 `tests 13 / pass 13 / fail 0`（`rem-r14-green.log`）。`review-r14.md` 原样脚本 8/8 退出 0，逐例输出 `success active 0` ×4 与 `uncertain disabled 1703196800000` ×4（`rem-r14-repro-r14.log`），与审核表的期望逐行一致。

## 同类排查

- **归属矩阵**（`_repro-r14-matrix.mjs` → `rem-r14-matrix.log`）：54 例，`BAD=0`。含 r13 的 31 例全量（接稿范围、接口请求、原因/时段、空白引用）+ 23 例同类：客户群来源（`new clients`/`customers`/`my patrons`/`returning clients`）、名词列举（`requests and commissions`）、大小写（`PORTRAIT`/`Portrait Requests`/全大写三类）、接口名后的名词补语（`for this work`/`for this artwork`）、去向/来源对象（`the API`/`your IP`/`our server`/`the CDN`/`HTTP`）、接口词与服务名词并存（`requests from clients via the API` 判站点）。
- **前几轮反例原样复跑**（代码再改后重跑）：`review-r12.md` 两段 6/6、6/6；`review-r13.md` 两段 6/6、8/8，四段脚本均退出 0。
- **直接消费方**：`tests/unit/account-health`、`tests/integration/b03`、`tests/unit/b12/946-*` 共 69 个文件 `tests 367 / pass 367 / fail 0`（`rem-r14-consumers.log`）。

## 账目、归属与锚点

- 生成器 `build-rows-update-r14.py` → `rows-update-r14.json`（seq 148/156/158，即 G-CAND-155/163/165），经 `apply-rows.py` 同时写回 `artifacts/B03/fill.json` 与验收矩阵，再由 `node tools/export-batch-table.mjs B03` 再生 `artifacts/B03/rule-table.md`。三载体逐字段核对 3/3：loc/plan 里转述的归属判据改写为本轮规则（接口词即站点、客户群来源仍接稿、大小写不敏感），ev 追加 r14 两个用例；状态仍「已实现」。
- 锚点：`page-identity.js:162-173`（`isNormalHomepage`）未变，其余 loc 段未动；`html-document.js` 未改。
- 归属快照 `contract-snapshot-rem-r14.json`：`modules=521`、`state=31`，`seqNeed/seqHave/seqMissing`（124、125）与 r13 逐项相同；`page-identity.js` 导出仍为 `isNormalHomepage`/`confirmHomepageIdentity`，依赖边未变。体积：`page-identity.js` 11148 B、新增用例 3978 B、集成用例 5711 B。

## 全仓首轮失败与处置

首轮 `node --test --test-concurrency=1`（`rem-r14-full-test.log`）得 `tests 3281 / pass 3279 / fail 1 / skipped 1`，退出 1：

1. **环境（rg 缺失，非本轮回归）**：`artifacts/B06/m1/occupancy-zero-reader.test.mjs` 以 `spawnSync rg ENOENT` 失败——本 shell 的 PATH 无 `rg`。处置：前置仓内临时目录 `artifacts/closing-32/_tools/node_modules/@vscode/ripgrep-win32-x64/bin`（ripgrep 15.0.0，不改全局环境），单文件复跑 1/1 通过；第二轮全仓运行时前置该目录。
2. **环境（代理）**：首轮消费方运行在 `946-debt11-production-baseurl.test.mjs` 失败（`{checked:1, restored:0}`）——本机 `HTTP_PROXY`/`HTTPS_PROXY` 指向 127.0.0.1:7897，生产探活用例经代理外发。清空三项代理变量后 69 个文件 `367/367` 通过（`rem-r14-consumers.log`，该文件已由第二轮覆盖）。

末轮全仓（`rem-r14-full-test2.log`）：退出 0，`tests 3281 / pass 3280 / fail 0 / cancelled 0 / skipped 1`，`752117.9212 ms`；PATH 前置 ripgrep 15.0.0。唯一跳过为 `r5 B1 监听不过`（全部候选端口被本机现有代理占用，环境不可构造），与 r13 相同。

## 门禁

| 指令或范围 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1`（全仓） | 退出 0，`tests 3281 / pass 3280 / fail 0 / cancelled 0 / skipped 1`，752117.9212 ms（PATH 前置 ripgrep 15.0.0） |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 条；151 已实现 / 30 未实现 / 15 待依赖） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| 代码后缀文件 `>20000 B` 计数 | `CODE_COUNT=0` |

全仓运行在测试进程内清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`（未清空时 `946⑤ 默认生产配置…` 会经本机代理外发而失败，与本轮改动无关，见上节）。

## 五项判据逐条表态

1. **功能完整**：F-12 的三个反例均已修复并有可运行证据——单元用例名 `155/F-12 接稿范围的来源与大小写不改变归属，接口请求后接作品补语仍是站点告示`、集成用例名 `155/F-12 接口请求告示与命名制表符不误恢复，接稿来源与大小写不改变归属`，加 `review-r14.md` 原样脚本 8/8 与 54 例矩阵。seq 148/156/158 的账目证据同步再生，未丢 seq 覆盖。勾选表逐行终态按「收口判据」第二段统一执行，本轮不据此改判。
2. **模块化**：四子条逐条自证——① 依赖接口不依赖实现：`page-identity.js` 只经 `html-document.js` 的导出函数取记录，未深引用内部路径或字段；② 单一职责：`page-identity.js` 的输出全部是账号主页证据，移走「这个文档是不是该账号主页」则其全部输出一起失效，本轮只替换其中一个谓词的判定表达；③ 组合优先于继承：未新增 `extends`，复用仍是函数注入；④ 状态纪律：未新增模块级可变状态，补语切分无正则状态、词表初始化后只读，快照 31 个状态持有者与 r13 相同。单文件上限：`CODE_COUNT=0`，被改文件 11148 B。
3. **禁止补丁套补丁**：同一规则仍只有一处权威实现——告示归属只在 `isArtistScope`（旧的 `ARTIST_SCOPE`/`REQUEST_ROUTE`/`isInterfaceName`/`ARTWORK_ACRONYMS` 已删除而非保留成旁路），告示定位只在 `pageUnavailable`，字符引用解码只在 `decodeEntities`（本轮未动）。没有覆写、兼容层或后置迁移。
4. **禁止给不存在的东西加判定、校验**：未放无调用方的公开面（未新增导出）；未重复校验上层已保证的不变量（URL/平台/UID 仍由 `probe-verdict.js` 核实）；未写不可达分支（`CLIENT_SCOPE`、接口词、服务名词、两者皆无四条路径均有用例覆盖）；未为「以后可能」写回退，接口词表只收有证据的站点侧词。
5. **必须留下良好的修改空间**：改动集中在一个函数的判定表达，`isNormalHomepage` 未改；同一事实各只表示一处——「哪些词属站点接口」只在 `INTERFACE_WORDS`，「哪些词是服务名词」只在 `ARTIST_NOUN`，「哪些补语只属于账号主人」只在 `CLIENT_SCOPE`；新增用例按功能边界单列文件，不牵动其他批次。
