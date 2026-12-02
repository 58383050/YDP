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

BATCH=B12
SEQ=835,920,946
MUTATE=artifacts/B12/m6-r1.md

允许写：`artifacts/B12/m6-r1.md`（唯一报告）及本条所需 `src/`、`tests/`；其余目录只读；允许执行测试、构建与校验命令取证，不提交。**不要**动 `artifacts/B12/fill.json`、`rule-table.md`、`debt.md`、`rulings.md`、`review/`。

## 任务：B12 M6 施工（SEQ 835 / 920 及 B12-DEBT-11 ⑤）

- **交付报告路径**：`artifacts/B12/m6-r1.md`（先落骨架、逐项写盘，不提交 git）。
- **权威裁决原件**：`artifacts/B12/rulings.md`（R-02、R-04、R-07）、`artifacts/B12/debt.md`（B12-DEBT-07、B12-DEBT-08、B12-DEBT-11 ⑤）、`AGENTS.md` §0（冻结原件样式基线）。
- **交付顺序（强制）**：**用例（红）→ 实现（绿）→ 门禁与指纹**。用例文件以 seq 前缀命名（`835-*.test.mjs`、`920-*.test.mjs`、`946-*.test.mjs`）。

### 一、SEQ 835（B12-DEBT-07 / R-02）：添加画师八种等价输入
1. 生产入口 `POST /api/identify`（`src/server/identity/identify.js` 及按功能边界拆分的新模块，复用既有 `src/server/platform/source-url.js`、`src/server/platform/profile.js` 与 `httpGet` 唯一出网通道）必须全部接受以下**八种等价输入**：
   - ① 画师主页 URL（含 Pixiv `/users/<uid>`、本地化 `/<lang>/users/<uid>`、`/u/<uid>`、`member.php?id=<uid>`，及 Y/D 主页或通用 `/profile/<platform>/<uid>`）；
   - ② 作品链接 URL（Pixiv `/artworks/<pid>`、`member_illust.php?...illust_id=<pid>`，Y `/post/show/<yid>`，D `/posts/<did>` 等）；
   - ③ 图片 PID（Pixiv 作品 ID）；
   - ④ 作者 UID（Pixiv 作者 ID）；
   - ⑤ Y 站 yid（Yande.re 作品 ID）；
   - ⑥ Y 站作者标签（Yande.re artist tag）；
   - ⑦ D 站作者标签（Danbooru artist tag）；
   - ⑧ D 站 did（Danbooru 作品 ID）。
2. 解析与证据规则（守 PF-005 证据闸与 R-02 裁定）：
   - 作品链接／图片 PID／yid／did／作者标签经真实站点接口（测试中指向本地假平台真实 HTTP socket，走 `httpGet`）解析出对应画师身份；
   - 解析出**唯一画师**时视为明确证据，传入 `artistId` 可直接建立关联（经既有 `autoAssociate → writeBinding` 唯一写路径）；
   - 解析出**多个候选画师**时不得自动绑定，全部进入人工确认候选队列；
   - 查无结果、非 2xx、CF challenge 或网络失败时返回 `uncertain` / `unreachable`，不写绑定；
   - 删除既有反向守卫 `tests/unit/b12/835-deny-work-pid-as-p-homepage.test.mjs`，以新的 `835-*.test.mjs` 覆盖全部八种输入识别到同一画师、多候选进人工确认、无结果与网络异常反例。

### 二、SEQ 920（B12-DEBT-08 / R-04）：视口底部全局操作提示条
1. 在 `src/web/` 新增独立的全局操作提示条组件（例如挂载于 `src/web/App.vue` 顶层），**不得与 `NewArtistToasts`（seq 388—410 结果页新增画师轻提示）合并**。
2. 行为与视觉约束：
   - 固定在**视口底部**，在用户执行右键菜单操作（如 `CardContextMenu.vue` 等卡片右键动作）及其他界面操作后展示操作成功／失败提示，并在超时后自动消失；
   - 视觉样式须取自冻结原件样式块（`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` 第 63/64/66 行）或同源 Vuetify 2.7 原生构件（如 `v-snackbar` 底部定位与原件一致的配色/圆角/间距），禁止自造新视觉体系；
   - 提示文案统一收口至单一文案出处（如 `labels.js` 或独立操作文案模块，不散落内联硬编码）；
   - 若引入模块级可变状态，必须复用既有 `@state-holder`（如 `src/web/shell/store.js`）或显式按规范登记 `@state-holder`，确保全部读写方清晰可查。
3. 补齐 `tests/unit/b12/920-*.test.mjs`（或对应 `tests/unit/web/920-*.test.mjs`）验证底部定位、右键/操作触发显示、自动消失、与 `NewArtistToasts` 隔离、单一文案出处；同时确保 `npm.cmd run build`（Vite 前端构建）exit 0。

### 三、B12-DEBT-11 ⑤（R-07 收尾）：生产探活 `baseUrl` 注入与 `/users/<uid>` 主页形态闭环
1. `src/server/main.js` 装配 `createAccountHealthServices` 时注入 `baseUrl: config.platformBaseUrl`（与 `identifyBaseUrl: config.platformBaseUrl` 同源），闭合生产探活相对路径 `/profile/<platform>/<uid>` 必败缺口。
2. 确认并补齐生产探活路径及 `/users/<uid>` 主页形态的可运行用例（`tests/unit/b12/946-debt11-production-baseurl.test.mjs`），验证真实组合根/服务装配下 `baseUrl` 注入生效与真实 Pixiv `/users/<uid>` 主页可正确解析。

### 四、硬约束与门禁（全部须在报告中贴实际命令与输出）
1. **单文件体积 ≤ 20,000 B**：尤其注意 `src/server/main.js`（当前 19,596 B）与 `src/web/` 文件，禁止超限；`Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }` 必须 `COUNT=0`。
2. **最高要求 2—5 自证**：报告末尾逐项自证模块化（依赖单向、单一职责、无新增 `extends`、状态纪律）、无补丁套补丁、无无调用方死导出/重复校验/不可达分支、同一事实单处表示。
3. **验证命令**：
   - 先跑新用例红态并记录摘要；
   - 实现完成后跑定向用例、B12 全套、全仓串行 `node --test --test-concurrency=1`（0 fail）；
   - 跑 `npm.cmd run build`（exit 0）；
   - 跑四条校验器（`verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B12`、`verify-readers.mjs`）与 `node tools/export-contract.mjs`（`missing=0`）；
   - 产出候选指纹（文件数、总字节数、SHA-256）写入 `artifacts/B12/m6-r1.md`。
