# B02 施工方案报告（r1）

主方案：`artifacts/B02/construction-plan.md`（分卷 `candidates/b02-plan.47235b4d.{1,2,3}.md`，拼接 sha 前 8 位 `47235b4d`）。本报告为汇总，判定细节一律以主方案 §6 与 `rule-table.md` 各行 loc/plan 为准。

## 1. 七块落点汇总

| 块 | 条数 | 交付边界 | 主要落点 |
|---|---:|---|---|
| B02-01 | 25 | 来源适配层本体 | adapters/*、priority.js、port-pool.js、detail-queue.js、detail-cache.js、refresh.js、cache-governor.js |
| B02-02 | 20 | 作品候选/版本/失效/元数据/标签域 | works/admission.js、works/backfill.js、works/versions.js、works/availability.js、works/metadata.js、priority.js、failure.js |
| B02-03 | 14 | 连接、登录过期、本地服务、限速、否定型 | connection-state.js、accounts/login.js、sessions.js、limits.js、config.js（核验对象）、src/web/api.js |
| B02-04 | 8 | S03 两行、S06 自愈、账号管理四行 | adapters/registry.js、network-health.js、accounts/repository.js、accounts/login.js |
| B02-05 | 4 | 引用记录（双重登记行），零新增实现 | 随 seq 90/92/93/97 主行同组用例取证 |
| B02-06 | 2 | 全局条目，零新增实现 | 1036→priority.js；1044→accounts/login.js |
| B02-07 | 2 | 领域登记，零新增实现 | 1072→priority.js/failure.js；1082→cache-governor.js |

块间不重复：每条规则唯一主实现文件（主方案 §6「主」列）；B02-05/06/07 证据直接引主行测试名，不双计。

## 2. 75 条覆盖计数

- **未实现 → 本批实现落点：70 条**，全部在 §6 表有「主→次」落点与层（SRV 45 / 含 UI 9 / 含 DB 3 / 负向 13 / 含接缝标注 8，一行可属多层）。
- **不涉及：5 条**（seq 596、597、600、817、1095）——保持原判定与证据编号不变，不为它们写任何实现（§6 仅占位）。
- 接缝标注的 8 行（603/612/811/812/813/1044 等）＝本批落事实层、展示/执行面在目标批复核；全部沿用 fill.json 已登记的跨批引用/移交条目，**未新增任何移交登记**（新增属内容层，须回一审）。

## 3. `[选择]` 清单（共 6 处：沿用 4 + 新增 2）

| # | 来源 | 内容 | 理由与替代 |
|---|---|---|---|
| 1 | 沿用 seq 1036 loc | 优先级唯一实现模块归属（priority.js），设置入口分离给 B10 | 原件未规定代码组织；替代（各条独立实现）被 AGENTS.md §3 排除 |
| 2 | 沿用 seq 1044 loc | 登录检测落 accounts/login.js、失效提醒展示落 B08 分层 | 检测与展示两职责；替代（并入 M03 展示）被既有分工否定 |
| 3 | 沿用 seq 94 plan(5) | 槽仲裁参数采内置常量＋队列观测收敛 | 原文明文不定秒数/预留口数/抢占阈值；可配置阈值＝变相新增设置 |
| 4 | 沿用 seq 96 plan(4) | 详情专属通道采内置有界并行预算，不暴露设置项 | 原文禁无限并发、未给数值，且明文「不预设固定并行数/每口专属槽数」 |
| 5 | 新增 | Pixiv 受控浏览器＝puppeteer-core 连本机 Chrome/Edge＋专用 user-data-dir＋CDP 提取会话 | 原文只定体验未定机制；替代＝内嵌 WebView（无依据）或手贴 Cookie（1098 明文禁止） |
| 6 | 新增 | 凭据加密密钥取 config.json 专用键（环境变量可覆盖），落盘仅密文 | 原文只要求加密保存；替代＝OS 凭据库（测试复杂度不成比例） |

已登记在 fill.json notes 的 `[选择]`（seq 1036、1044、94、96）全部沿用、未重开；新增 2 处均已在主方案 §9.1 写明理由与替代方案。

## 4. 接缝表（与主方案 §7 一致；全部沿用已登记条目，不代验、不代实现）

| 方向 | 内容 | 现状 |
|---|---|---|
| B02→B03 | sessions.js 桩→同签名真实现；`usableSession` 无合法会话仍返回 null（B03 行为不变），有会话走既有「需登录＋有会话」判定；**B03 侧零改动**，桩删除、只剩一条读取路径 | M1 回归验证 |
| B02→B04 | 端口池快照只读＋同一分配器；GM-324/325 门控将来在 admission 上游接入（不建钩子）；GM-164 日志域归 B04 | 已登记（notes 4/11/15） |
| B02→B05 | 断网读缓存（811）、预览回退展示（598/1072）、详情 UI 接线（95–100、101–104）、GM-038（693）、标签展示位（612→1040） | 已登记（notes 5/11/16） |
| B02→B06 | G-CAND-95 落盘校验（89）、GM-120（740）、813 恢复执行器（RUN-04 1070）订阅恢复事件；下载只调 port-pool | 已登记（notes 11/17） |
| B02→B08 | 812/1044 失效提醒展示与跳转（依 G29 顺序 1053），消费本批 publish 事实 | 已登记（notes 4） |
| B02→B10 | 优先级调序/适配器开关/实例登记入口的设置界面 | 已登记（各行 loc） |
| B03→B02 | seq 88 的画师人工确认与禁错跨源关联以 B03 既有产物（已收口）核对 | B02 执行时核对 |

## 5. 里程碑（M1–M7，共 7 段；段内自验后进下一段）

| 段 | 内容 | 预估规则数 | 段验收命令 |
|---|---|---:|---|
| M1 | 账号、会话与本地服务（迁移 007、accounts/*、sessions 真实现、受控浏览器登录、822/823/824/814） | 11 | `node --test tests/unit/platform/accounts*.test.js tests/integration/platform/{accounts,sessions}*.test.js` ＋ `npx playwright test tests/e2e/platform-accounts.spec.js` |
| M2 | 来源优先级、失效判定与作品模型（priority/failure、works/* 五件、594 补扫） | 19 | `node --test tests/unit/platform/{priority,failure,works}*.test.js tests/integration/platform/works*.test.js` |
| M3 | 适配器、注册表与网络自愈（adapters/*、registry、network-health、9/49 负向） | 6 | `node --test tests/unit/platform/adapters*.test.js tests/integration/platform/network-health*.test.js` ＋ `node tools/scan-konachan-net.mjs` |
| M4 | 端口池与并发参数（port-pool、limits） | 8 | `node --test tests/unit/platform/{port-pool,limits}*.test.js` |
| M5 | Pixiv 启动查新与缓存治理（refresh、cache-governor、811 保护集） | 5 | `node --test tests/integration/platform/refresh*.test.js tests/unit/platform/cache-governor*.test.js` |
| M6 | 高清详情通道与详情缓存（detail-queue、detail-cache） | 14 | `node --test tests/unit/platform/{detail-queue,detail-cache}*.test.js tests/integration/platform/detail*.test.js` |
| M7 | 连接状态、否定型收口与全批 gate（connection-state、前端封装、13/599/606/612/820） | 7 | `npm test` ＋ `node tools/verify-batch-table.mjs B02` ＋ `node tools/verify-schedule.mjs` ＋ `node tools/verify-readers.mjs` |

合计 70（不涉及 5 条不计段）。依赖只向后（M2 的错误类别先以最小面定义、M3 落适配器），禁止回改前段公共面。

## 6. 五项逐条表态

1. **功能完整**：70 条未实现全部有逐条落点与验法（主方案 §6，判据仍回 `rule-table.md` 各行 plan，不丢 seq 覆盖）；5 条不涉及保持不动；双重登记 8 组与引用/登记块随主行同组用例取证、不双计。
2. **模块化**：新代码全部收敛 platform 单域（adapters/accounts/works 子域＋横切模块），依赖单向、跨域只经组合根注入（§1.2/§1.3）；每域可脱离 UI 以本地假站点 socket 驱动（§11），`node --test` 全覆盖。
3. **禁止补丁套补丁**：sessions 桩删除而非旁路，唯一会话读取路径；优先级 6 行、双重登记 8 组、端口池、失效确认门、候选准入各只有唯一权威文件（§0/§6/§7）；无覆写链、兼容层或后置迁移修缮。
4. **禁止给不存在的东西加判定**：端点仅 5 个且全有本批调用方；B04 门控钩子、B08 展示位、B10 设置端点、port-pool 对外快照 API 均不预建（§4/§7）；不涉及 5 条零实现，无可达性存疑分支。
5. **必须留下良好的修改空间**：新表非键列留待后续批迁移；work 顶层标识不替 B04/B05 预建模；既有文件改动 8 处中 5 处为纯增量/注释级（§10）；里程碑段间禁回改前段公共面（§8）。

### 报告末尾自证（不违反第 2—5 项）

- **2 模块化**：本方案新增 21 个服务端文件全部位于 `src/server/platform/` 单一被依赖层，唯一出网点 `http-get.js` 不变；跨域事实只经 `main.js` 注入（§1.3 五个调用点全部列出）；全部验收为 `node --test`＋本地 socket，无 UI 依赖。
- **3 禁止补丁套补丁**：本方案明令删除 sessions 桩（不是「先查桩再查真」）；fill.json 已裁定的全部「将来落 B02/M03 …」收敛为本批唯一实现点；未提出任何覆写、旁路、兼容层或对基线的后置修缮。
- **4 禁止给不存在的东西加判定、校验**：§4 负向清单逐项列出「不建」；§3.1 端点表逐个标注调用 seq；对 B04/B06 的接缝只登记不导出；不涉及行不写实现、不写校验。
- **5 必须留下良好的修改空间**：迁移惯例「非键列后续批追加」；作品顶层建模留给 B04/B05；B10/B08/B06 的接入点均为「存储/事实已定、界面/执行待接」的单点；§10 改动清单证明任一小改动（如换登录机制）只触单文件。
