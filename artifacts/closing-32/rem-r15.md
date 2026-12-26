# CLOSING-32 整改 r15（仅 F-12）

## 候选与范围

`BATCH=B03`，`SEQ=25`。基线 `artifacts/closing-32/review-r15.md`，只处理其 **F-12** 的两项回归与同类。判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」），本报告末尾逐条表态。未执行 git 提交。

本轮写入：`src/server/account-health/page-identity.js`（实现）、`tests/unit/account-health/155-notice-attribution.test.mjs`（扩用例）、`tests/integration/b03/155-homepage-notice-vocabulary.test.mjs`（扩用例）、三份账目（`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`、`artifacts/B03/rule-table.md`）、本报告、`rows-update-r15.json`、`build-rows-update-r15.py`、`contract-snapshot-rem-r15.json`、`rem-r15-*.log`、`_repro-r15-matrix.mjs`、`_check-carriers-r15.mjs`。

## F-12 的两项回归与根因

整改前以 `review-r15.md` 的两个样本与同类样本复现：单元用例与集成用例均为红（见下节日志），自查矩阵 8 例与期望相反（两项回归各 1 例 + 同类 6 例），与审核报告所记 `tests 5 / pass 3 / fail 2` 同因。

| 独立样本 | 期望 | 整改前实际 | 根因 |
| --- | --- | --- | --- |
| `artistDiscordServerIconCommissions`：`Temporarily unavailable for Discord server icon commissions. Existing clients can still contact me.` | 恢复 | `uncertain / disabled / 1703196800000` | `INTERFACE_WORDS` 只问「补语里是否出现接口词」：`server` 命中即整句判站点。`server` 修饰的是委托画什么，不是请求的去向 |
| `siteMaintenanceWorkInProgress`：`Temporarily unavailable for maintenance, work will be completed shortly. Please try again later.` | 复检 | `success / active / 0` | 补语捕获不认逗号，吞掉后一子句 `work will be completed shortly`；`work` 是服务名词，整句被判成接稿范围 |

两项同属一条链：`page-identity.js` 归属判定 → `probe-verdict.js:98`（`isNormalHomepage` 不通过即 `not_normal_homepage`）→ `probe-runner.js` 恢复账号或保持停用。两项回归都出在 r14「把词形命中提升为整段归属」这一处判据表达上，不是两处独立缺陷。

## 修复

**`src/server/account-health/page-identity.js`（告示归属的唯一实现点）**

1. **补语在逗号处结束**（`:94-99`）：`COMPLEMENT_BREAK = CLAUSE_BREAK + ','`，只用于无主语告示的补语捕获。逗号后可另起一个有自己主语的子句，它的 `work` 不属于前一句的 `for` 补语。主语与状态之间的跨度（`:81-83`）仍用原 `CLAUSE_BREAK`，`The page, due to maintenance, is unavailable` 一类插入语不受影响。
2. **归属改看「名词归属 + 接口词语法位置」**：
   - `:110` `ARTIST_SERVICE_NOUN`（`commissions?|hire|orders?|trades?`）：站点不接稿、不接单、不做交易，这些名词只属于账号主人；接口词修饰它们说的是委托画什么，不改变归属。
   - `:112` `AMBIGUOUS_NOUN`（`requests?|work`）：同时指站点接口请求与账号主人接稿，只有它们需要接口词消歧。
   - `:133` `PP_PREPOSITION`、`:135-151` `namesInterfaceTarget`：接口词只有在**紧贴两义名词**（`API requests`、`network requests`）或**作两义名词后介词短语的宾语中心词**（`requests to our server`、`from this network`）时才说明请求的去向。
   - `:153-171` `isArtistScope`：`to [new] clients`/`while I …` → 接稿；无 `for` 补语 → 站点；无服务名词（`for maintenance`、`for the API`）→ 站点；接稿服务名 → 接稿；两义名词 → 看接口词去向。

删除的机制（替换而非保留成旁路）：r14 的「补语内出现任意接口词即站点」整句词命中（原 `tokens.some((word) => INTERFACE_WORDS.has(word))`）。`pageUnavailable`（`:176`）与 `isNormalHomepage`（`:196-207`）的判定主体未改；后者因新增去向判定函数与注释下移 34 行，账目锚点同步为 `page-identity.js:196-207`。

### [选择] 归属方向与名词分类

原件只要求「排除错误/拦截页，证据不足时保持不确定」，没有规定文案词表。本轮取「先看名词归属，再看接口词是否表示请求去向」：

- 站点不会接稿：`commissions`/`hire`/`orders`/`trades` 作中心名词时，任何接口词都不能把这句话变成站点接口告示。这同时覆盖 `Discord server icon commissions`（`server` 隔一个词修饰图标）与 `server commissions`（`server` 紧贴修饰），不依赖相邻距离。
- 替代方案 A：保留「补语里出现接口词即站点」——`review-r15.md` 第 1 项回归，不取。
- 替代方案 B：只按「接口词紧贴名词」判——`server commissions` 仍会误停用（本轮单元用例 `serverCommissions` 即此样本），不取。
- 替代方案 C：引入词性标注或完整句法分析——超出原件义务，且与「不解析散文」裁定相悖，不取。
- 残留边界（保守方向，宁停用不误恢复）：接口词作任一介词短语的宾语中心词即判站点，`for requests from clients on the Discord server` 会判站点；`for requests from a bot` 仍落回接稿范围（r14 已登记）。两者均未在原件给出词表，不为此扩表。

## 用例（红 → 绿）

先写用例并取红态，再改实现。

- `tests/unit/account-health/155-notice-attribution.test.mjs:77` `155/F-12 修饰委托对象的接口词不改变接稿归属，逗号后另起子句的 work 不是接稿范围`：6 个资料样本（`Discord server icon commissions`、`Discord icon commissions` 对照、`server emote commissions`、`endpoint illustration commissions`、`server commissions`、`API commissions`）必须 `success`；5 个告示样本（`for maintenance, work will be completed shortly`、`for maintenance, commissions will resume soon`、`for maintenance, the work will resume soon`、`for upgrades, work will be completed shortly`、句号版对照）必须 `uncertain / not_normal_homepage`。
- `tests/integration/b03/155-homepage-notice-vocabulary.test.mjs:77` 在 r13/r14 的 16 例上补 4 例（真实停用路由 + 回环 HTTP + 临时库，每例独立夹具、推进 30 天、`runDueProbes()`）：`artistDiscordServerIconCommissions`、`artistDiscordIconCommissionsControl`（恢复）、`siteMaintenanceWorkInProgress`、`siteMaintenanceSentenceControl`（保持停用并复检），断言 verdict、账号状态与 `nextDueAt` 三者一致。

红态（实现改动前实跑，均退出 1）：`rem-r15-red-unit.log`（`AssertionError: discordServerIconCommissions`，`actual: 'uncertain'` / `expected: 'success'`，`tests 2 / pass 1 / fail 1`）、`rem-r15-red-integration.log`（`AssertionError: artistDiscordServerIconCommissions`，同因，`tests 1 / pass 0 / fail 1`）。

绿态：

| 范围 | 实际结果 |
| --- | --- |
| `155-notice-attribution` + `155-page-failure-notice` + `155-normal-homepage-structure` + `155-preload-data-entity-decoding` | 退出 0，`tests 47 / pass 47 / fail 0`（`rem-r15-green-unit.log`） |
| `155-homepage-notice-vocabulary` + `155-saved-homepage-maintenance` | 退出 0，`tests 8 / pass 8 / fail 0`（`rem-r15-green-integration.log`） |
| `review-r15.md` 原样脚本 5 例 | 退出 0，`tests 5 / pass 5`；逐例 `success active 0` ×2、`uncertain disabled 1703196800000` ×3（`rem-r15-repro-r15.log`） |
| `review-r14.md` 原样脚本 8 例 | 退出 0，`tests 8 / pass 8`（`rem-r15-repro-r14.log`） |
| `review-r12.md` 两段、`review-r13.md` 两段脚本 | 四段均退出 0（`_repro-r12-1/2.ps1`、`_repro-r13.ps1`、`_repro-r13-p.ps1`） |

## 同类排查

- **归属矩阵**（`_repro-r15-matrix.mjs` → `rem-r15-matrix.log`）：71 例，`BAD=0`。含 r14 的 54 例全量（r13 的 31 例 + r14 的 23 例，逐条原样保留）+ r15 的 17 例：接口词修饰委托对象（`server`/`endpoint` 隔词与紧贴、全大写）、接口词修饰接稿服务名（`API commissions`）、逗号后另起子句（`work`/`commissions`/`the work`/`upgrades` 四种）、句号版对照、`API requests for this work` 对照。整改前同一矩阵对两项回归的样本实跑失败（与两份红态日志同因）。
- **直接消费方**：`tests/unit/account-health`、`tests/integration/b03`、`tests/unit/b12/946-*` 共 69 个文件 `tests 368 / pass 368 / fail 0`（`rem-r15-consumers.log`）。
- **归属快照**（`contract-snapshot-rem-r15.json`）：`modules=521`、`state=31`、`seqNeed/seqHave/seqMissing`（373、124/125）与 r14 逐项相同；逐模块比对只有 `page-identity.js` 的 `bytes` 变化（11148 → 13163），`exports`（`isNormalHomepage`/`confirmHomepageIdentity`）与两条 `import` 边逐字相同，`stateHolders` 仍为空。

## 账目、归属与锚点

- 生成器 `build-rows-update-r15.py` → `rows-update-r15.json`（seq 148/156/158，即 G-CAND-155/163/165），经 `apply-rows.py` 同时写回 `artifacts/B03/fill.json` 与验收矩阵，再由 `node tools/export-batch-table.mjs B03` 再生 `artifacts/B03/rule-table.md`。
- 三载体逐字段核对 3/3（`_check-carriers-r15.mjs` → `CARRIERS=PASS rows=3 bad=0`）：`loc`/`plan` 里转述的归属判据改写为本轮规则（两义名词、接稿服务名、接口词语法位置、逗号后子句），`ev` 追加 r15 两个用例；状态仍「已实现」，B03 仍 151 已实现 / 30 未实现 / 15 待依赖。
- 锚点：`page-identity.js:162-173` → `page-identity.js:196-207`（`isNormalHomepage` 因新增判定函数下移）；全仓 `src/`、`tests/` 与各批 `fill.json`、验收矩阵已无旧锚点。`html-document.js` 未改。
- 体积：`page-identity.js` 13163 B、`155-notice-attribution.test.mjs` 6684 B、`155-homepage-notice-vocabulary.test.mjs` 6804 B。

## 全仓与门禁

全仓 `node --test --test-concurrency=1`（`rem-r15-full-test.log`）：退出 0，`tests 3282 / pass 3281 / fail 0 / cancelled 0 / skipped 1`，754341.0853 ms。唯一跳过为 `r5 B1 监听不过`（全部候选口被本机现有代理占用，环境不可构造，与 r13/r14 相同）。运行前把仓内临时目录 `artifacts/closing-32/_tools/node_modules/@vscode/ripgrep-win32-x64/bin`（ripgrep 15.0.0）前置到 PATH，并在测试进程内清空 `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY`（与 r14 相同的两项环境处置，未改全局环境）。

| 指令或范围 | 实际结果 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 条） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0` |

## 五项判据逐条表态

1. **功能完整**：F-12 的两项回归均已修复并有可运行证据——单元用例名 `155/F-12 修饰委托对象的接口词不改变接稿归属，逗号后另起子句的 work 不是接稿范围`、集成用例名 `155/F-12 接口请求告示与命名制表符不误恢复，接稿来源与大小写不改变归属`，加 `review-r15.md` 原样脚本 5/5 与 71 例矩阵。seq 148/156/158 的账目证据同步再生，未丢 seq 覆盖。勾选表逐行终态按「收口判据」第二段统一执行，本轮不据此改判。
2. **模块化**：四子条逐条自证——① 依赖接口不依赖实现：`page-identity.js` 仍只经 `html-document.js` 的公开函数取记录、经 `pixiv-user-verdict.js` 的公开入口核 P 站，快照里两条 `import` 边与导出面未变，未深引用内部路径或字段；② 单一职责：模块输出全部是「这个文档是不是该账号主页」的证据，移走该问题则 `isNormalHomepage`/`confirmHomepageIdentity` 的输出一起失去归属，本轮只替换其中一个谓词（告示归属）的判定表达；③ 组合优先于继承：未新增 `extends`，复用仍是函数注入；④ 状态纪律：未新增模块级可变状态，词表与名词分类初始化后只读，补语切分无正则 `lastIndex` 状态，快照 31 个状态持有者与 r14 相同。单文件上限：`CODE_COUNT=0`，被改文件 13163 B。
3. **禁止补丁套补丁**：同一规则仍只有一处权威实现——告示归属只在 `isArtistScope`（r14 的整句词命中是替换，不是保留成旁路），补语边界只在 `COMPLEMENT_BREAK`，告示定位只在 `pageUnavailable`，字符引用解码只在 `decodeEntities`（本轮未动）。没有覆写、兼容层或后置迁移。
4. **禁止给不存在的东西加判定、校验**：未放无调用方的公开面（未新增导出）；未重复校验上层已保证的不变量（URL、平台、UID 仍由 `probe-verdict.js` 核实）；新增的三条分支（接稿服务名、两义名词、无服务名词）均有用例覆盖，无不可达分支；未为「以后可能」写回退，词表只收有证据的站点侧词。
5. **必须留下良好的修改空间**：改动集中在一个谓词及其两个辅助函数，`isNormalHomepage` 主体未改；同一事实各只表示一处——「哪些名词只属于账号主人」在 `ARTIST_SERVICE_NOUN`，「哪些名词两义」在 `AMBIGUOUS_NOUN`，「接口词怎样才算去向」在 `namesInterfaceTarget`，「补语到哪里结束」在 `COMPLEMENT_BREAK`；新增样本按功能边界加在既有两个用例文件，不牵动其他批次。
