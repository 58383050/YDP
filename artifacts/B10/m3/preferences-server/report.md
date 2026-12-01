B10_M3_PREF_SERVER: BLOCKED

# B10 M3 偏好包后端施工报告（seq 84）

## 0. 阻塞与基线

**代码与用例已落盘，但一次都没有运行过。** 本会话所有进程启动均失败，红态、绿态都没有我的实测。

| 尝试 | 实际输出 |
|---|---|
| PowerShell `git log`、`node --version`；Bash `git status`；Glob、Grep | `EUNKNOWN: unknown error, uv_spawn` |
| 写完用例后 `node --test …84-preference-package-http.test.mjs`（取红） | 同上 |
| 实现后 `node --test`（84 两文件）、`node --version`、收尾重试（84、86 三文件）、`git status` | 同上 |

- 基线：`.git/refs/heads/main`＝`797ed3bc5ea5181bf97aa646772b1262f803bd04`。工作区状态未能核对。
- 顺序偏差：本报告骨架在读完源码之后、写用例之前才落盘，晚于派单要求的「先落骨架」。
- 唯一现有实测来自主控的 `artifacts/B10/m3/red-node-main.txt:13,29`：实现前 `84-preference-package.test.mjs` 以 `ERR_MODULE_NOT_FOUND` 失败（整文件红，6 条断言体当时未执行）。
- 新增的 HTTP 用例**没有红态证据**，补法见 §4。
- 原文依据：`artifacts/B10/rule-table.md:13`（G-CAND-90 逐字列）；后发裁决读了 `R275_后发工程决定.md`、`G557_规则效力裁决.md`，未见改写 G90 的条款。未能检索 `09_需求补全与用户裁决/`。

实际改动：

| 路径 | 改动 |
|---|---|
| `src/server/settings/preference-package.js` | 新建 |
| `src/server/settings/routes.js` | 接三个端点 |
| `src/server/http/routes.js:167` | 仅 `createSettingsRoutes({ priority, db, prefs: uiPrefs })`；只用了授权声明里的 seq 84 接线，退出链未动 |
| `tests/integration/settings/84-preference-package-http.test.mjs` | 新建，7 条 |

共用路由联动（静态核对）：新路径均在 `/api/settings/preference-package` 下，路径段固定，不遮蔽 B05、B06、B09 路由；`priority` 是原实例，515 的名称重算不丢。

## 1. 逐义务：实现位置、用例、命令与实际输出

记号：P＝`src/server/settings/preference-package.js`；H＝`84-preference-package-http.test.mjs`；U＝既有 `84-preference-package.test.mjs`。
命令统一为 §4 第 1 条；**每一行的实际输出都是「未运行（uv_spawn）」**，下表是落点索引，不是通过证据。

| G90 义务段 | 实现位置 | 用例 |
|---|---|---|
| 主动独立导出 | `P:97-104`；`routes.js:26-30` | H「导出覆盖全部可迁移偏好键…」「只导出用户设置过的项…」；U「导出包带格式识别信息…」 |
| 主动独立导入、明确应用 | `P:111-127`；`routes.js:36-40` | H「冲突逐项反馈…」；U 同上 |
| 缓存上限、快捷键、来源优先级等可迁移项往返 | `P:21-35`、`P:86-92` | H「导出覆盖全部…」；U「…原样到达新环境」 |
| 导入前校验支持项目与兼容性（只读预览） | `P:54-94`、`P:106-109` | H「不兼容的包、非法值、非法排序…400 且零写入」「两端来源集合不同…」；U「导入前校验格式与版本…」「非法值或破坏固定相对次序…」 |
| 未知项不静默写入 | `P:77-80`、`P:87-88` | U「包内未知项与非偏好项列为不支持…」；H「两端来源集合不同…」 |
| 冲突项反馈且不静默覆盖 | `P:84`、`P:117-124` | H「冲突逐项反馈…」；U「预览只读；冲突项逐项列出…」 |
| 失败不留半套 | `P:113` | H「应用中途写入失败时整次回滚」 |
| 排除历史、原图、图库路径、管理库、凭据与令牌 | `P:21-23`、`P:97-104`（只读白名单偏好键与来源代号） | U「导出排除…登录凭据」；H 第 1 条（锚点与备份份数不迁移） |
| 格式识别信息，且不开启版本检查 | `P:16-18` | U「导出包带格式识别信息…」；`1079-keep-and-forbidden.test.mjs` |
| 组合根接线 | `src/server/http/routes.js:167` | H「组合根接线…走既有名称重算」 |
| 不取消整库备份恢复与安全保护 | 备份域未改 | 无新用例 |

端点：

| 方法与路径 | 请求体 | 200 响应 |
|---|---|---|
| `GET /api/settings/preference-package` | — | `{format, formatVersion, preferences, sourcePriorities}` |
| `POST …/preference-package/preview` | 包本身 | `{conflicts, unsupported}` |
| `POST …/preference-package/apply` | `{package, overwrite?}` | `{applied, conflicts, unsupported}`（`conflicts`＝保留本机值的项） |

格式、版本、结构、取值或排序非法返回 400，整包零写入。

## 2. [选择]（待主控裁定）

| [选择] | 理由 | 替代 |
|---|---|---|
| 可迁移键＝`WATERFALL_PREF_KEYS` 减去 `waterfall_anchor`、`managed_backup_keep_daily`。**比红态报告的清单多出主题、严格／宽松、列数、黑名单** | 都是现有非敏感用户偏好；G553 把列数列为显示偏好，漏掉即迁移不全。原文「例如」不是穷举 | 按红态报告只带缓存、快捷键、排序、六项显示偏好；黑名单因已有独立导入导出而排除 |
| 备份保留份数不迁移 | 导入较小值会导致本机备份被清理 | 纳入，并接 `onPrefUpdated` 触发清理 |
| `task_split_ratio` 不迁移 | 键与校验在 `crawl/task-routes.js`，不在偏好键表；纳入须搬权威 | 纳入（改 `ui-pref-catalog.js`、`task-routes.js`） |
| 只导出用户设置过的项 | 缺省值带出会制造假冲突 | 导出全部生效值 |
| 冲突＝本机已有且不同；来源排序整体为一项 `sourcePriorities` | 沿用红态报告 | 按维度分三项 |
| 两端来源集合不同（或移动本机不可用来源）：排序列入 `unsupported`，其余照常 | 不让来源差异阻断全部偏好迁移，且排序零写入 | 整包 400 |
| 排序合法性用不带名称序消费方的解析器在事务内试写后回滚 | 预览与应用同一判法，不复述固定次序规则，不发面板通知 | `priority.js` 导出只读校验函数 |
| 包标识 `grill-me-preferences`、版本 1；端点名如 §1 | 红态用例只要求字符串与数字 | 任意其他命名 |

## 3. 未覆盖项与范围外路径

功能缺口：

1. **快捷键语义校验不全**（seq 84，影响「导入前验证兼容性」）。服务端 `validatePrefValue` 只查记号形状；未知动作、同作用域重键、缺项的手改包会被接受，前端载入时整表退回默认。判法在 `src/web/shell/hotkeys.js`，服务端不应反向依赖。须改 `src/server/platform/ui-pref-catalog.js`、`src/web/shell/hotkeys.js`，并把判法移到 `src/shared/`。现有 `PUT /api/ui-prefs/waterfall_hotkeys` 同样如此。
2. **前端入口与「预览→明确应用」界面链路未做**（派单排除前端）。`tests/e2e/settings/84-preference-package.spec.js` 仍应为红。seq 84 不能据本单判「已实现」。
3. 「未来新增图源启用开关」现无对应设置，未做。
4. 未能全仓检索，**未盘点** `ui_pref` 之外是否还有用户偏好，也未核对是否有测试枚举全部 API 路由。

结构欠账（不阻断本单，建议授权后收掉，均属 seq 84）：

| 路径 | 内容与必要性 |
|---|---|
| `src/server/platform/ui-pref-catalog.js` | 应由它导出可迁移键清单与「落库值→接口值」解码。现在 `P:22,27-28` 写了三个键名字面量，`P:26-31` 持有编码的反向知识 |
| `src/server/platform/priority.js` | 未导出维度表，`P:46-50` 与 `routes.js:13-15` 各列一次三维；`P:63` 依赖其两个错误消息文本区分「本机不支持」与「非法」 |

## 4. 复跑命令

仓库根，PowerShell。

1. seq 84 与相邻用例（预期全绿，未证实）：
```powershell
node --test tests/integration/settings/84-preference-package.test.mjs tests/integration/settings/84-preference-package-http.test.mjs tests/integration/settings/86-no-reset-all.test.mjs tests/integration/settings/1079-keep-and-forbidden.test.mjs tests/integration/settings/514-source-priorities.test.mjs tests/integration/settings/515-priority-transaction.test.mjs tests/integration/settings/515-save-takes-effect.test.mjs
```

2. 补 HTTP 用例红态（隔离工作树，预期 7 条全红：端点 404；仅为推断）：
```powershell
$wt = "$env:TEMP\r275-red84"
git worktree add --detach $wt 797ed3b
New-Item -ItemType Directory -Force "$wt\tests\integration\settings"
Copy-Item tests\integration\settings\84-preference-package-http.test.mjs "$wt\tests\integration\settings\"
New-Item -ItemType Junction -Path "$wt\node_modules" -Target "$PWD\node_modules"
node --test "$wt\tests\integration\settings\84-preference-package-http.test.mjs"
cmd /c rmdir "$wt\node_modules"   # 必须先单独移除联接，再删工作树
git worktree remove --force $wt
```
若 `797ed3b` 缺 `_app-process.mjs` 或夹具，一并从当前树复制。

3. gate：
```powershell
node --test
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
node tools/verify-batch-plan.mjs
node tools/verify-schedule.mjs
node tools/verify-batch-table.mjs B10
node tools/verify-readers.mjs
node tools/export-contract.mjs --seqs 84 --out artifacts/B10/m3/preferences-server/contract-snapshot.json
git diff --stat
```
全量 `node --test` 里 1105 的 3 条红态用例本单未实现，预期仍失败（见 `red-node-main.txt`）。

## 5. 最高要求 2—5 自证

均为人工阅读结论，未经机检或运行。

- **2 模块化**：偏好包模块只回答「偏好如何打包、识别、应用」；经导出面依赖 `db.js`、`priority.js`、`ui-pref-catalog.js`；无 `extends`，无可变模块级状态；路由工厂只做接线。例外：对排序错误消息文本的耦合（§3）。20 KB：两个源文件与新用例目测远低于上限，**未机检**。
- **3 无补丁套补丁**：取值校验、排序合法性、名称重算都复用原权威；无覆写、旁路、兼容层或迁移。
- **4 不给不存在的东西加判定**：三个导出函数各有端点调用；`overwrite` 数组检查与包结构检查针对外部输入。响应字段目前只有用例读取，界面消费方随前端单落地。未为「启用开关」预建结构。
- **5 修改空间**：**部分达标**。新增显示偏好自动进包；新增其他非字符串偏好须加解码项（H 第 1 条会失败提醒）。三个键名字面量、三维列举与解码表是重复表示风险，收法见 §3。

功能完整：**不成立**。没有运行证据，且有 §3 的缺口。未提交，未改账，未接生产，未用真实凭据，未读旧工程；未改前端、B02 refresh 与清单外文件。
