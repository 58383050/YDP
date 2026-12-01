B12_M1_GUARDS: PASS

# 判据范围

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

# 逐 seq 锚点与守卫

原件以 `_intake/extracted/R275_D018/02_现行规则原件_已修正/PF_CURRENT.json` 的序号位置（seq 829→index 0）重核；`artifacts/B12/rule-table.md` 与 `fill.json` 自 881 起 PF 序号错位，以原件为准。

| seq | 锚点 文件:行 | 用例文件 | 断言点 | 实测末行 |
|---|---|---|---|---|
| 832 | `src/server/library/renamer.js:46`（`doRename` 先建新目录后搬移）；`src/server/library/naming.js:156`（同名改名纯函数） | `tests/unit/b12/832-auto-rename-keeps-original-directory.test.mjs` | 真库真文件扫描→改名，原图字节从旧目录移到新目录；旧目录消失，路径无第二套表示 | `pass 1 / fail 0` |
| 833 | `src/server/attribution/routes.js:29`（受理端点）；`src/server/attribution/review.js:96`（结论入口）；`src/server/attribution/confirm.js:77,159`（标签/P UID 人工批准写入体） | `tests/unit/b12/833-manual-correction-approval-evidence.test.mjs` | 真库真 HTTP：未带明确证据时 P UID/D 标签保持 open、无绑定；人工 confirm 携证据后才 resolved/绑定 | `pass 2 / fail 0` |
| 835 | `src/server/identity/identify.js:47,118`（真实 `/api/identify`）；`src/server/platform/profile.js:22`（主页 URL 反解） | `tests/unit/b12/835-deny-work-pid-as-p-homepage.test.mjs` | 假平台服务 + 真识别端点：作品 PID 页返回 `uncertain`、无候选；账号 UID 路径被接受 | `pass 1 / fail 0` |
| 837 | `src/web/platform/AccountPanel.vue:16,54`（UID/名渲染与 P/D 白名单）；`src/server/platform/routes.js:24`（账号三字段白名单） | `tests/integration/b12/837-account-panel-field-surface.test.mjs` | 真库存凭据后真 `/api/platform/accounts` 只出平台/UID/平台用户名，序列化无 cookie/cipher/iv；组件模板无敏感绑定 | `pass 1 / fail 0` |
| 841 | 缺席，由守卫用例承担（Y 源独立登录入口无实现体） | `tests/integration/b12/841-no-y-standalone-login.test.mjs` | 真实平台路由：`POST /api/platform/login` 对 `Y` 返回 400，对 `P` 返回 200；不注册第二套 Y 登录端点（`\/api\/platform\/login` 仅 P/D 通用入口） | `pass 1 / fail 0` |
| 846 | 缺席，由守卫用例承担（单画师手动补源按钮无实现体） | `tests/integration/b12/846-no-single-artist-manual-supplement.test.mjs` | 真实审核路由无 `supplement/u-supp` 端点，探测返回 404；保留原审核面 | `pass 1 / fail 0` |
| 851 | 缺席，由守卫用例承担（跨画师自动归属无实现体）；`src/server/attribution/review.js:21,145`（KINDS 唯一权威＋普通冲突人工裁决） | `tests/integration/b12/851-no-coop-auto-attribution.test.mjs` | 真审核受理面拒绝 `work_coop_auto_release`；source_conflict 的 confirm 不写归属；普通 work_owner 在冲突未裁决时 409，无自动归属 | `pass 1 / fail 0` |
| 854 | `src/server/attribution/review.js:96`；`src/server/attribution/routes.js:41`；`src/web/review/item-model.js:6` | `tests/unit/b12/854-free-note-keeps-pending.test.mjs` | 真审核端点提交 `other_note`：文字保存、状态仍 open、计入待核、无归属写入 | `pass 1 / fail 0` |
| 861 | 缺席，由守卫用例承担（新一轮查新重复入口无实现体）；`src/server/crawl/routes.js:24`（历史全量重扫唯一入口） | `tests/integration/b12/861-no-global-new-round-entry.test.mjs` | 真实抓取路由无 `new-round/recompute` 端点（探测 404），`POST /api/crawl/rescan` 仍唯一可用 | `pass 1 / fail 0` |
| 875 | `src/server/waterfall/routes.js:28`（首屏入口）；`src/server/waterfall/snapshot.js:22,41`（首屏 head 由同一快照给出）；`src/server/waterfall/order.js:12,21` | `tests/integration/b12/875-visible-first-fill.test.mjs` | 真库上真实 `GET /api/waterfall` 返回 200、同快照 `items/page/version`，后续页由 version 异步取 | `pass 1 / fail 0` |
| 881 | `src/server/similarity/comparator.js:164,205`（相似度比较唯一实现）；`src/server/similarity/cluster-store.js:11`（同画师簇持久化） | `tests/unit/b12/881-same-artist-similarity-clusters.test.mjs` | 真比较器对两组封面产出 `match/no_match`；真库启动轮次→替换簇→读回锚点成员一致 | `pass 1 / fail 0` |
| 882 | `src/server/download/repository.js:26,205`（作品＋页键任务身份与在途）；`src/web/waterfall/download-badge.js:8`（卡片状态唯一出面） | `tests/unit/b12/882-multi-page-status-isolation.test.mjs` | 真库同作品两页各自建任务、各自在途；徽标只对 `downloadState=downloaded` 的页显示，另一页不继承 | `pass 1 / fail 0` |
| 883 | `src/server/cover/fetcher.js:148,152`（本地原图优先读）；`src/server/library/content-key.js:5,9`（内容身份唯一算法） | `tests/unit/b12/883-cover-reuses-local-original.test.mjs` | 真 sharp 本地原图＋真 fetcher：命中本地即出 webp，远端调用计数 0 | `pass 1 / fail 0` |
| 888 | `src/web/waterfall/PreviewImage.vue:49`（详情顺时针 90° 变换）；`src/web/waterfall/preview-model.js:9,21,41`（同源导航模型） | `tests/unit/b12/888-preview-detail-rotates.test.mjs` | 真实组件模板含 `rotate(this.angle)`；卡片动作与详情共用 +90；导航/高清地址同源 | `pass 1 / fail 0` |
| 913 | `src/web/waterfall/preview-model.js:9,15,21,41`（序列/定位/步进/缩放守卫） | `tests/unit/b12/913-cross-image-navigation-preserves-position.test.mjs` | 真纯函数：快照序列定位、首尾停住、放大非 FitToPage 不换图，返回位置由同一序列保持 | `pass 1 / fail 0` |
| 918 | 缺席，由守卫用例承担（热门/收藏/按标签自动切换流无实现体）；`src/server/waterfall/routes.js:25`（真实路由全集） | `tests/unit/b12/918-no-auto-stream-switch.test.mjs` | 真实瀑布流路由全集精确等于五条既有端点，无 hot/favorite/tag-stream/auto-switch | `pass 1 / fail 0` |
| 919 | `src/server/waterfall/snapshot.js:41,66`（冻结快照与失配拒绝）；`src/server/waterfall/view.js:52`（失败不改当前视图） | `tests/unit/b12/919-error-keeps-current-content.test.mjs` | 真视图先建快照；版本失配 `seekPage` 返回 `stale_view`，原快照 items 原样保留 | `pass 1 / fail 0` |
| 920 | `src/web/waterfall/ViewFilterControl.vue:11,18`；`src/web/shell/store.js:337,404`；`src/server/waterfall/filter.js:13` | `tests/unit/b12/920-source-platform-filter.test.mjs` | 真实控件与 store 只切严格/宽松与已选来源，无 source/platform picker；真路由无来源再选端点 | `pass 1 / fail 0` |

# 聚合实测

```
node --test <18 个 seq 文件>          → tests 19 / pass 19 / fail 0 / duration_ms 1873
node tools/export-contract.mjs --seqs 832,… → SNAPSHOT modules=434 seq=245/18 missing=0 state=19
Get-ChildItem tests/unit/b12,tests/integration/b12 -File | ? Length -gt 20000 → 0
node D:/tmp/b05-fp.cjs（开工） → FILE=1240 BYTES=88365 SHA=6dc13d4fad7fbd51067e6ea3213e2e1c654a9dd42747c98c2b7e51b4de6757ad
node D:/tmp/b05-fp.cjs（收工） → FILE=1258 BYTES=89903 SHA=79686bb8860437b3f111c07cbe00db9b7e64515622de759b4a71b0ac8a6c8aa1
```

# 最高要求 2—5 逐条表态

- **2 模块化**：新增只有 `tests/**` 与本报告，未改 `src/`，无新增 `extends`、无模块级可变状态、无跨层深引用；用例按 seq 单文件拆分，最大 2990 B，全部低于 20 KB。
- **3 禁止补丁套补丁**：未新增实现体或旁路；缺席型义务仅由真实出面扫描验证，未造兼容层、未改基线。
- **4 禁止给不存在的东西加判定、校验**：未新增公开面；守卫只用既有产品导出与真实 HTTP/库/渲染出面，未写不可达分支，未为「以后可能」留回退。
- **5 良好修改空间**：每条义务一个 seq 前缀文件，锚点直接指现行权威实现；测试是只读守卫，后续实现变化只需改对应单文件。

B12_M1_GUARDS: seqs=18 guarded=18 missing=0
