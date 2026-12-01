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
# 一审：B12 M3 画师名反查 + 启动自动改名 + 画师存在性（全量首轮）

BATCH=B12
SEQ=946,832
MUTATE=artifacts/B12/review/m3-first.md

允许写：`artifacts/B12/review/m3-first.md`；其余目录只读；允许执行测试与校验命令取证，不提交。**不要**动 `artifacts/B12/fill.json`、`rule-table.md`、`debt.md`、`rulings.md`。

本单为 M3 首轮全量：对全部交付项建立问题池，不引用任何历史审核结论。

## 候选

- 施工报告：`artifacts/B12/m3-artist-autorename.md`（末行 `seq=2/2 gate=PASS`）
- 裁决依据：`artifacts/B12/rulings.md` 的 **R-06**（作品三态）、**R-07**（画师存在性三态 + 五个误判入口）、**R-08**（启动后台改名 + 实时刷新口径）
- 实测依据：`artifacts/B12/artist-existence-probe-2026-11-30/report.md`、`artifacts/B12/seq-946-live-probe-2026-11-30/report.md`
- 代码：当前工作区未提交状态

## 一、R-07 画师存在性（DEBT-11）

逐条核对，任一入口被当作缺失证据即 FAIL：

1. **网络错误优先**：`connection`／`timeout`／`read_failed`／`ok=false` 一律 `uncertain`，绝不产出 absent；Y/D 适配器断线与查无都返回 `artist:null`，调用方必须看 `ok`/`outcome` 才继续；
2. **P 判据唯一**：只认 `/ajax/user/<uid>?full=1`，且 `body.userId` 与请求 UID 精确相等才判 present；absent 只认该端点 404 + `User has left pixiv or the user ID does not exist.`；`/profile` 等通用路由的 404、`{"error":true}` 裸 404 一律不得作数；
3. **Y/D 按名字必须精确匹配**：`200 []` 才是本次查无；近似结果（`$am` → `$ami`）不得取首条当匹配；
4. **403 / `cf-mitigated: challenge` / 429** → `uncertain`，保持原状态；
5. **站点降级对照**：判 absent 前同批查一个已知存在对照项，对照也查不到即 `uncertain`；
6. **多口一致**：原口 + 最多 4 个可用备用口结论一致且池健康才判 absent；任一口非结论即中止；
7. **生产接线**：确认真实平台 baseUrl 注入（非相对路径、非猜域名），且 `/users/<uid>` 主页形态能被解析；给出实际调用链 `文件:行`。

## 二、作品号反查（946 反查链）

1. 只按本地图片名解析出的作品号查询，**不得按旧画师名搜索**；
2. 三站端点与取名字段：P `/ajax/illust/<pid>` → `userName`；Y `/post.json?tags=id:<yid>` → `tags` 中精确 `artist:`；D 专用端点 → `tag_string_artist`；
3. 反查失败／无结果不得改名，保留原名；
4. 每画师最多取 3 个代表作品的去重口径可核。

## 三、启动后台改名 + 三处事务（832 复用）

1. 非阻塞：`server.listen()` 之后经 `setTimeout(...,0)` 起跑，不延迟对外服务；作业级异常只记录不终止服务；
2. 标准名：YWiki > Y > D > P，复用既有权威函数，无第二份实现；同名不改；
3. 三处一致：图库画师目录 / 一层子目录图片名 / 包根同名目录及 `.mpkg`、`.bin`，同一事务、失败整次回滚；
4. 逐画师隔离：单画师失败（目标占用、网络错）只进 skipped，不影响其余；
5. 广播：改名成功后发出 `panel-changed` 且前端既有订阅能重取 `GET /artist-panel`；不实现瀑布流重取（用户已裁定手动刷新即可）。

## 四、结构与红线

1. 无新增 `extends`；模块间只经导出的函数签名注入，不深引用对方内部路径/字段；
2. 无新增未登记 `@state-holder`；新模块优先纯函数；
3. 无不可达分支、无无调用方公开面、无「以后可能」回退；
4. 单文件 ≤20000 B；
5. 无同一业务规则的重复实现（尤其标准名求解、改名事务）。

## 五、必须自跑的命令（输出贴实际结果）

```text
node --test --test-reporter=tap "tests/unit/b12/946-work-artist-reverse.test.mjs"
node --test --test-reporter=tap "tests/unit/b12/946-artist-existence.test.mjs"
node --test --test-reporter=tap "tests/unit/b12/946-name-source-precedence.test.mjs"
node --test --test-reporter=tap "tests/integration/b12/946-startup-autorename.test.mjs"
node --test --test-reporter=tap "tests/integration/b12/946-profile-homepage.test.mjs"
node --test --test-reporter=tap "tests/integration/platform/danbooru-fetch-post.test.mjs"
node --test --test-reporter=tap "tests/unit/server/config.test.js"
```

另核：报告 §4 的 `101/101`、`106/106` 可复现。

## 六、报告格式

首行 `# 一审：B12 M3`，逐条给 `F-xx`（阻断）与 `W-xx`（观察），每条附文件:行 + 复现命令 + 实际输出。末行：

```text
M3_FIRST_END: fail=<n> warn=<n>
```
