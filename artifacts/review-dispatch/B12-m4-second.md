判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。
功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

# 二审：B12 M4 回链解析与 Pixiv UID

BATCH=B12
SEQ=940,831
MUTATE=artifacts/B12/review/B12-m4-second.md

允许写：`artifacts/B12/review/B12-m4-second.md`；其余目录只读；允许执行测试与校验命令取证，不提交。历史报告（含 `B12-m4-first.md`）只读。

## 分诊（主控填，REVIEW.md §4.5）

本单为首轮施工复核，无上轮 FAIL，分诊表不适用。

## 范围

本里程碑首轮二审，做全量：独立判 M4 交付的 R-10 全类、真实准入接线、Pixiv UID 解析、结构项与回归。不引用一审结论作为证据；一审 `artifacts/B12/review/B12-m4-first.md` 只用于比对本轮是否有未覆盖的判据。

- 施工报告 `artifacts/B12/m4-source-backlink.md`。
- 施工派单 `artifacts/dispatch/B12-m4-source-backlink.md`（§七 含 R-10 补充九类）。
- 裁决 `artifacts/B12/rulings.md` 的 R-10 与「R-10 补充」为唯一口径来源。

## 必核

1. R-10 补充九类逐类有用例、红态可复现、绿态真实：语言段作品页、`member_illust.php`、`i*/img*` 旧域、带哈希 CDN、`_pN`／`_big_pN`／无页号、ugoira、尺寸与缩略图后缀、`/i/<PID>`、Y／D 帖子别名、Yande MD5。
2. Y／D 帖子别名与 Yande MD5 只解析、不接准入：施工理由为「不是归同证据」。独立判该理由是否成立；不成立按 §1.1 判阻断并指出接入位置与应产生的行为，成立记观察。
3. `pixiv.me`：可信跳转取 UID；跳转失败、非 `pixiv.net`／`pixiv.me` host 一律未知；用户名为可变标识不得直接当 UID。
4. 负例：`illust/123`、`user/123` 裸路径、`example.invalid/www.pixiv.net/...` 等假 host 不得取身份；未识别、重定向失败、网络异常一律未知，不得判不存在。
5. 旧正则与包装函数（`PIXIV_ARTWORK_RE`／`PIXIV_IMG_RE`／`PXIMG_PAGE_RE` 及其函数）在 `src/`、`tests/` 内无残留读点；删除未破坏既有调用方。
6. `src/server/platform/source-url.js` 的单一职责：移走「source URL → 身份事实」这个问题，其全部输出是否一起失效；admission 与 profile 是否只经公开函数消费。
7. 结构：无新增 `extends`、无未登记模块级可变状态、单文件 ≤20000 B、无仅测试读取的无主公开面。
8. 回归：定向 33、B12 套件 239、全量串行 0 fail 在本候选上独立复现；四校验器与归属快照 `missing=0`。
9. 一审 7 条观察（W-01…W-07）是否需要升判：只有属 §1 五类且给 `文件:行` 与复现路径的才可判阻断，其余维持观察。

## 命令

```text
node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/940-*.test.*" "tests/unit/b12/831-*.test.*" "tests/integration/b12/940-*.test.*" "tests/integration/b12/831-*.test.*"
node --test --test-concurrency=1
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B12
node tools/verify-readers.mjs
node tools/export-contract.mjs --seqs 940,831 --out D:/tmp/b12-m4-second-contract.json
```

体积检查按钩子代码后缀统计 `>20000 B`；需求包核查按 `AGENTS.md` §6 跑一次。

## 报告格式

首行 `# 二审：B12 M4`；末行：

```text
B12_M4_SECOND_END: closed=<n>/9 fail=<n> warn=<n>
```
