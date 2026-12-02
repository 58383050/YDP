B12_M6_FIRST_R2: FAIL/3

# B12 M6 一审 r2

以 `artifacts/B12/review/B12-m6-first.md` 为基线，复核四项根因、本轮改动及直接消费方。946 作品级沿用 M5 收口。网络取证使用回环服务及离线拦截。

## F-01 · CLOSED · 835 无响应头的真实主页关联

`src/server/identity/input-resolve.js:79`–`:82` 经 `confirmPixivUser` 查询，`:104`–`:129` 只在平台适配器确认同一 UID 后产出 `homepage_link` 强证据。有目标画师时，真实路由用例确认写入自动绑定。`tests/unit/b12/835-homepage-evidence.test.mjs` 五例独立通过，覆盖 `/users`、`/<lang>/users`、`/u`、`member.php`、查无、挑战、断线及无自报头的通用 `/profile` 弱候选。831 的独立联动用例一并通过。旧式主页的另一条新回归见 F-05。

## F-02 · OPEN · 946⑤ 默认生产恢复仍依赖夹具响应头

类别为生产义务缺失（`REVIEW.md` §1.1）。依据 `artifacts/B12/debt.md:19` 的 ⑤、本轮要求的真实主页探活与恢复，以及 `artifacts/B12/artist-existence-probe-2026-11-30/report.md:19` 记录的真实主页重定向形态。

`src/server/main.js:87` → `src/server/account-health/probe-runner.js:114` → `src/server/platform/profile.js:10` 默认生成 `https://www.pixiv.net/users/18026`。真实子进程测试证明了发出正确地址并能走恢复分支，但 `tests/unit/b12/_946-pixiv-intercept.mjs:22`–`:26` 人为注入 `x-account-uid`、`x-page-kind`、`x-homepage`。`src/server/platform/http-get.js:211`–`:213` 只从这些响应头取值。`src/server/account-health/probe-verdict.js:26`–`:32` 在真实形态 URL 成功反解后仍要求 `pageKind === 'profile'` 和账号头匹配。生产调用链缺少从正常页面响应取得这两项身份事实的步骤。

独立反例在临时副本中仅从拦截夹具移除上述三个合成响应头，保留成功状态、HTML 类型和正确最终 URL，并将未匹配出网限制为回环。执行 `node --test --test-name-pattern='无 baseUrl 覆盖' tests/unit/b12/946-debt11-production-baseurl.test.mjs`，真实 `main.js` 子进程在 `:272` 实得 `{checked:1, restored:0}`，期望 `{checked:1, restored:1}`，退出码 1。本条已修正 URL 构造，恢复仍缺可用的身份证据路径。补证应维持既有身份、主页结构和异常判定门槛。

## F-03 · OPEN · 835 新锚点仍指错分派位置

类别为证据锚点失真（`REVIEW.md` §1.1、`AGENTS.md` §5）。`artifacts/B12/fill.json:52` 与 `artifacts/B12/rule-table.md:18` 同步记为 `input-resolve.js:60,199（八种等价输入与真实主页核对）`。`src/server/identity/input-resolve.js:60` 确为主页核对，`:199` 实际是 Y 站分支调 `resolveNames`，八种输入的分派入口在 `:226`。可用 `rg -n 'return resolveNames|export async function resolveIdentifyInput' src/server/identity/input-resolve.js` 核对。此锚点仍未指向它声称的实现。

旧反向守卫的路径已撤下。机器比对三行的 `loc`、`ev`、`status` 均为 `sync=true`，列出的源码和用例路径均存在，数字锚点范围均有效。920 的挂载、计时、文案、触发和用例锚点已补齐，946 的新增注入、URL 构造、子进程用例锚点均落在对应实现。校验器 PASS。835 的行号语义错误是本项剩余阻断。

## F-04 · CLOSED · 920 提示条接口收敛

`src/web/shell/operation-notice.js:1`、`:7`–`:24` 登记与实际调用一致。右键和 DPY 仅调 `showOperationNotice`，组件仅调 `currentOperationNotice` 并读取冻结的文案对象，响应式容器和定时器留在持有者内。`seq` 已删。`src/web/shell/operation-labels.js:3`–`:12` 的表为私有，仅导出由状态持有者消费的 `operationMessage`。920 八例和生产构建均通过。

## F-05 · 新增 FAIL · 旧式主页带匹配账号头时跳过强制核验

类别为需求义务回归（`REVIEW.md` §1.1、§4.2）。`artifacts/B12/rulings.md:224` 要求从 `member.php` 提取 UID 后调用 P 画师接口核对。r1 旧式入口及旧式终点核验位于自报头分支之前。r2 删除该分支后，`src/server/identity/input-resolve.js:69`–`:82` 的自报头匹配分支先返回强证据，`submitted.legacy` 随之失去原有强制核对作用。`src/server/platform/profile.js:29`–`:33` 仍暴露旧式标识，便于核实该入口确切可达。

独立离线回放经 `tests/unit/b12/_835-platform.js` 的真实 HTTP 路由与真实库提交 `{url:'https://www.pixiv.net/member.php?id=9001',artistId}`。`fetchGet` 注入 HTTP 200、末端 `https://www.pixiv.net/en/users/9001`、`accountUid:'9001'`，假平台的 `users` 为空。实得 `{"status":200,"strength":"strong","outcome":"ok","requests":[],"accounts":1}`。`requests:[]` 表明站点专属核对没有发出，绑定已落库。此组合由本轮调整分支优先次序所致。应覆盖旧式入口重定向后即使带自报头也须核对、核对失败时数据库无绑定的断言。

## 独立运行记录

| 命令 | 实际输出 |
| --- | --- |
| `node --test "tests/unit/b12/83[15]-*.test.mjs" "tests/integration/b12/83[15]-*.test.mjs" tests/integration/b12/946-profile-homepage.test.mjs tests/unit/b12/946-debt11-production-baseurl.test.mjs tests/unit/account-health/probe-verdict.test.js tests/unit/web/920-operation-notice.test.mjs` | `tests 72 / pass 72 / fail 0 / skipped 0`，退出码 0 |
| 临时候选副本执行 `npm.cmd run build` | `747 modules transformed`、`built in 19.03s`、`EXIT=0` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，158 已实现、3 待依赖、1 未实现 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1838` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | `SNAPSHOT modules=451 seq=256/3 missing=0 state=21` |
| `Get-ChildItem src,tests,tools -Recurse -File` 后按钩子扩展名过滤 `Length -gt 20000`，并读取 `Get-Item src/server/main.js` 的 `Length` | `CODE_COUNT=0`、`main.js=19763` |

指纹使用 `node --input-type=module` 读取 `src`、`tests`、`tools` 全部文件，按正斜杠相对路径排序，逐项拼接路径、NUL、文件 SHA-256 原始 32 字节、LF 后整体取 SHA-256。实得 `files=1384 totalBytes=6856310 fingerprint=f03859ea129c73003339bbb6d72d40c2c83e74f6c9e6a7cb015a81730c742810`，与派单一致。

B12_M6_FIRST_R2_END: closed=2/4 fail=3 warn=0
