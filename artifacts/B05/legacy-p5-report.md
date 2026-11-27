# 存量整改 P5 服务端按功能边界拆分 · 施工报告

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据，不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

施工依据：`ledger/legacy-remediation-plan.md` v4（§1.2 的 2-1／2-2／2-3／2-4／3-1，§3.4—§3.7，§2.1／§2.3）。方案与只读账本一字未改。

## 1. 本批结论

| 条目 | 结论 | 落码位置 |
|---|---|---|
| `2-1` | **CLOSED** | `src/server/platform/authorization.js`（新建）＋`src/server/main.js` |
| `2-2` | **CLOSED** | `src/server/library/rename-undo.js`（新建）＋`src/server/library/renamer.js` |
| `2-3` | **CLOSED** | `src/server/attribution/undo.js`（新建）＋`src/server/attribution/review.js` |
| `2-4` | **CLOSED** | `src/server/platform/accounts/browser.js`（新建）＋`src/server/platform/accounts/login.js` |
| `3-1` | **CLOSED（随 2-2 移动）** | `UndoFailure` 原样迁入 `rename-undo.js`，仍为 `class UndoFailure extends Error`；未改性质 |

产品文件只新建 4 个：`authorization.js`、`rename-undo.js`、`undo.js`、`browser.js`。无兼容转发层、无新增 `extends`、无新增模块级可变状态、无测试断言改动。

## 2. 逐条拆分记录

### 2-2 `renamer.js` 拆出回退/撤销体（先做）

- **拆分边界**：`rename-undo.js` 只负责「移动失败后的逆序回退」，含失败信号类型；`renamer.js` 保留计划器（`filePlan`／`planSource`）、执行器（`doRename`）、重试（`retryPendingRename`／`runBackgroundRetry`）、合并（`mergeArtistFolders`）、清理（`clearForArtist`）与 `pending()`。
- **迁出符号**：`UndoFailure`、`undoMoves`、`moveAll`（三者均为 `export`；`undoMoves` 仍被 `moveAll` 与主文件两处回退直接调用）。
- **接线**：`renamer.js:8` 改为 `import { UndoFailure, undoMoves, moveAll } from './rename-undo.js';`；4 处 `instanceof UndoFailure` 现位于 `renamer.js:146/:183/:217/:307`，全部使用同一 import；`renamer.js` 不再定义/再导出 `UndoFailure`。
- **落点行号**：`rename-undo.js:6`（类）、`:21`（`undoMoves`）、`:34`（`moveAll`）。
- **门结果**：本步后 `node --test` 1024 tests / 1023 pass / **0 fail** / 1 skip；`renamer.js` 19133 B → 17393 B，`rename-undo.js` 2022 B。
- **运行证据**：`tests/integration/library/renamer-rollback-undo.test.js`、`renamer-rollback-unique.test.js`、`renamer-rollback-terminal.test.js` 随全量 `node --test` 通过（`UndoFailure` 仍以 `name`／`cause` 被识别）。
- **自证（第 2—5 项）**：依赖仅为调用方注入的 `fsOps`；新文件无模块级状态、无 `extends` 新增（`3-1` 明确为存量迁移）；`UndoFailure` 单一导出点（第 3 条）；不复制回退逻辑、不新增判定（第 4 条）；回退与计划/执行分文件，改回退不触碰主文件其余 17 KB（第 5 条）。

### 2-3 `review.js` 拆出撤销写入体

- **拆分边界**：`attribution/undo.js` 只承载「撤销写入体」，与 `confirm.js`（确认写入体）同构；受理、结论应用分派、审计读面、批准闭合仍在 `review.js`。
- **迁出符号**：`undoDecision`（原 `review.js:183—245` 整体迁入）。`repairExecuted` **未迁出、未复制**，权威定义仍在 `review.js:183`。
- **接线**：`review.js:17` `import { createUndo } from './undo.js';`；`review.js:244—251` 以 `{ attributionRepo, identityRepo, requireItem, repairExecuted, changed, operator: OPERATOR }` 参数注入实例化；`review.js:256` 返回面改为 `undoDecision: undo.undoDecision`，`createReviewServices` 其余返回键不变。
- **静态/注入分界**：`undo.js` 静态 import `../errors.js`、`./ownership.js`、`../identity/binding.js`（`#unbindAccount` 调用点随函数迁入 `undo.js:35`）；repo／`identityRepo`／`requireItem`／`repairExecuted`／`changed`／`operator` 全部经工厂注入。`undo.js` 不 import `review.js`，无反向依赖。
- **落点行号**：`undo.js:7`（`createUndo`）、`:9`（`undoDecision`）、`:73`（返回面）；`review.js:183`（`repairExecuted`）、`:244`（装配）、`:256`（返回面）。
- **测试面**：`tests/` 下 7 个引用 `review.js` 的文件 import 零变化，断言零改动。
- **门结果**：本步后 `node --test` 1024 / 1023 / **0 fail** / 1 skip；`review.js` 16514 B → 13283 B，`undo.js` 3920 B。
- **运行证据**：撤销链既有用例（`tests/unit/attribution/review.test.js`、`tests/integration/attribution/repair-flow.test.js` 等）随全量 `node --test` 通过，`createReviewServices` 返回面未变。
- **自证（第 2—5 项）**：`createUndo` 依赖全经接口注入，方向 `review → undo` 单向；`repairExecuted` 保持单一权威（第 3 条）；`requireItem` 注入而非复制校验（第 4 条）；撤销写入体独立，后续改撤销只动一个文件（第 5 条）。

### 2-4 `login.js` 拆出浏览器启动器

- **拆分边界**：`platform/accounts/browser.js` 只负责受控浏览器启动与返回 `{ cookies, pageUrl, close }`；`login.js` 保留凭据加解密、流程状态机、会话判定与 `PROTOCOLS`。
- **迁出符号**：`CHROME_CANDIDATES` **随** `puppeteerLauncher` 一起迁入（常量只此一份）；`fs` import 随迁。
- **接线**：`login.js:17` `import { puppeteerLauncher } from './browser.js';`；`createAccountLogin` 的 `browserLauncher = puppeteerLauncher` 默认值（`login.js:94`）不变，6 个注入替身的测试文件零改动。
- **落点行号**：`browser.js:6`（`CHROME_CANDIDATES`）、`:13`（`puppeteerLauncher`）；`login.js:17`（import）、`:94`（签名）。
- **门结果**：本步后 `node --test` 1024 / 1023 / **0 fail** / 1 skip；`login.js` 15567 B → 14290 B，`browser.js` 1584 B。
- **运行证据**：`tests/integration/platform/*` 注入 `browserLauncher` 替身的登录链随全量 `node --test` 通过，`createAccountLogin` 签名与默认值不变。
- **自证（第 2—5 项）**：依赖单向 `login → browser`，无 `browser → login` 反向边；常量单一表示（第 3 条）；`browser.js` 只导出 launcher，无未消费公开面（第 4 条）；改启动器不触碰登录状态机（第 5 条）。

### 2-1 `main.js` 拆出授权/补捞面

- **拆分边界**：`platform/authorization.js` 承载授权身份分辨（`activePixivAccountUids` 模块私有 + `pixivAuthorization`）、P 端口资格核验（`qualifyPixivPorts`）、绑定后历史补捞（`onArtistAccountBound`）与 `isolationAccountUid`；`main.js` 只保留组合根装配与 `publishLoginFact`（一行投影，仍在 `main.js`）。
- **迁出符号**：`activePixivAccountUids`（保持私有，不导出）、`pixivAuthorization`、`qualifyPixivPorts`、`onArtistAccountBound` 共 4 个函数；返回面为 `{ pixivAuthorization, onArtistAccountBound, qualifyPixivPorts, isolationAccountUid }`。
- **依赖写全**：`createAuthorization({ db, login, journal, records, backfill, ports })`，对应 `db`、`platformLogin`、`factJournal`、`recordFetcher`、`platformBackfill`、`portQualifier`；`LIMITS` 改由 `authorization.js` 从 `platform/limits.js` 导入。
- **接线与构造序**：`main.js:50` 在 `repo` 前 `let authorization;`；`main.js:54` 的 `onAccountAdded` 改为惰性取 `authorization.onArtistAccountBound`；`main.js:148—155` 在 `portQualifier` 之后实例化；`main.js:161` `authorization.pixivAuthorization` 注入启动查新；`main.js:210` `authorization.isolationAccountUid` 注入端口观测；`main.js:281/:285` 启动链改接授权面。
- **`qualifyPixivPorts` 3 个调用点全部改接**：登录完成回调 `main.js:125`；补捞内部改为 `authorization.js:42` 同文件调用；启动链 `main.js:285`。
- **落点行号**：`authorization.js:5`（工厂）、`:9`（私有枚举）、`:16`（`pixivAuthorization`）、`:27`（`qualifyPixivPorts`）、`:37`（`onArtistAccountBound`）、`:55`（`isolationAccountUid`）、`:57`（返回面）。
- **门结果**：本步后（最终状态）`node --test` 1024 / 1023 / **0 fail** / 1 skip；`main.js` 17713 B → 15592 B，`authorization.js` 2984 B。
- **运行证据（inline smoke，无落盘）**：以假 `db/login/journal/records/backfill/ports` 实例化 `createAuthorization`，实际输出：

```
{"auth":{"accountUid":2,"cookies":"c=1"},"iso":2,"ports":8,"seen":[["P",9,2]],"events":[{"type":"backfill_completed","platform":"P","accountUid":9,"total":1}]}
```

  即：授权分辨、隔离账号注入值、8 个候选口逐口核验、补捞参数与事实日志均按原语义工作。
- **自证（第 2—5 项）**：依赖全部参数注入，`authorization.js` 不 import `main.js`；无模块级可写状态（`main.js` 的 `authorization` 槽属 §2.1 S-13 已登记组合根槽）；唯一 SELECT 未复制（第 3 条）；`isolationAccountUid` 有真实消费方 `portObserver`，不是空公开面（第 4 条）；授权/补捞不再与入口装配混居（第 5 条）。

## 3. 文件体积表

| 文件 | 改前 | 改后 | 说明 |
|---|---:|---:|---|
| `src/server/main.js` | 17713 B | 15592 B | −2121 B，授权/补捞面迁出 |
| `src/server/library/renamer.js` | 19133 B | 17393 B | −1740 B，回退体迁出 |
| `src/server/attribution/review.js` | 16514 B | 13283 B | −3231 B，撤销写入体迁出 |
| `src/server/platform/accounts/login.js` | 15567 B | 14290 B | −1277 B，浏览器启动器迁出 |
| `src/server/platform/authorization.js` | — | 2984 B | 新建 |
| `src/server/library/rename-undo.js` | — | 2022 B | 新建 |
| `src/server/attribution/undo.js` | — | 3920 B | 新建 |
| `src/server/platform/accounts/browser.js` | — | 1584 B | 新建 |

代码后缀体积机检（`*.js,*.mjs,*.cjs,*.jsx,*.ts,*.tsx,*.vue,*.css,*.scss,*.sass,*.less,*.html`）：`count=0`。数据 JSON（`pinyin-table.json`、`tag-cn.json`）按 PLAYBOOK §13 不计入 `CODE_COUNT`。

## 4. gate 原样输出（最终全跑）

```
== node --test ==
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 19712.0098
== verify-batch-plan ==
PASS V1–V7
== verify-schedule ==
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
== verify-readers ==
PASS ZERO-READER keys=959
== verify-batch-table B05 ==
PASS BATCH-TABLE B05
== size ==
0
```

每步中间门（均在下一步开始前执行）：

| 步骤 | `node --test` 末行组 | fail |
|---|---|---:|
| 2-2 后 | 1024 / 1023 / 0 / 1 | 0 |
| 2-3 后 | 1024 / 1023 / 0 / 1 | 0 |
| 2-4 后 | 1024 / 1023 / 0 / 1 | 0 |
| 2-1 后 | 1024 / 1023 / 0 / 1 | 0 |

## 5. 错位与偏差

- **无业务口径错位**。方案 §3.4—§3.7 的拆分边界、符号归属、调用点数量（`qualifyPixivPorts` 3 处、`instanceof UndoFailure` 4 处、`PROTOCOLS` 4 处使用）与实读一致。
- 仅行号/体积漂移：方案记录 `main.js` 17579 B，施工前实读 17713 B（前批已改动）；方案所记原始行号（`:117/:159/:166/:177/:134/:182/:321` 等）与施工前实读逐一对应，拆分后行号见 §2。未就地修改方案措辞。
- 方案字节为估算值，实际新文件为 2984／2022／3920／1584 B，均远低于 20000 B；不构成边界变更。

## 6. 五项表态

1. **功能完整：成立。** 2-1／2-2／2-3／2-4 四条全部落码，3-1 随 2-2 原样移动；行为为纯搬迁，`node --test` 1024 tests、1023 pass、**0 fail**、1 skip，四条校验器末行全部 PASS，体积 `count=0`。
2. **模块化：成立。** 四条均为单向依赖（`main → authorization`、`renamer → rename-undo`、`review → undo`、`login → browser`）；4 个新文件均为工厂/无状态函数，无模块级可写状态；未新增 `extends`（仅 3-1 允许的存量类原样迁移）；单文件全部 ≤20000 B。
3. **禁止补丁套补丁：成立。** `UndoFailure` 只在 `rename-undo.js` 定义且不从 `renamer.js` 再导出；`repairExecuted` 只在 `review.js` 定义；`CHROME_CANDIDATES` 只在 `browser.js` 一份；未建兼容层、未复制业务规则。
4. **禁止给不存在的东西加判定、校验：成立。** 新导出面均有真实消费方（`isolationAccountUid → portObserver`、`undoDecision → createReviewServices` 返回面、`puppeteerLauncher → createAccountLogin` 默认注入）；未新增重复校验或不可达分支。
5. **必须留下良好的修改空间：成立。** 回退、撤销写入、浏览器启动、授权/补捞各自独立成文件；同一事实只有一处表示；后续单点修改不再牵动入口/主文件其余职责。
