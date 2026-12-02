B12_M6_FIRST_R3: FAIL/3

# B12 M6 一审 r3

基线 `artifacts/B12/review/B12-m6-r2-first.md`。本轮复核 F-02、F-03、F-05 及本轮 Diff 的直接消费方。以下结论限于工作区实测快照，两次复算一致。

## F-02 · OPEN · 946⑤ 无合成头的正例已通，主页恢复门槛被放宽

类别为需求义务失真（`REVIEW.md` §1.1）。`artifacts/B12/debt.md:19` 要求真实探活，`artifacts/B12/rulings.md:148`–`:150` 要求挑战保持原状态。规则原件 `G_CURRENT_EFFECTIVE_CLEAN.json:983`、`:1031`（G-CAND-155、G-CAND-163）要求正常主页结构并排除错误、登录及不可核实页面。

正向链经 `src/server/account-health/probe-runner.js:77,121` 传入出网函数。真实 `main.js` 子进程用例在默认配置下请求 `/users/18026`，夹具仅为主页提供 HTML 内容类型，并回答 `/ajax/user/18026?full=1`。实得 `{checked:1, restored:1}`。r2 的合成头依赖已经解除。

r3 新增的 `src/server/account-health/probe-verdict.js:27`–`:39` 在 `accountUid` 为空且 `pageKind` 非 `profile` 时调用 `page-identity.js:8`–`:30`。主页的挑战标记及错误页标记未挡住该分支。该分支只核验画师资料接口；资料存在无法确认此前收到的响应是正常主页。成功随后由账户健康调用链用于恢复。

独立离线执行 `node --input-type=module` 导入 `classifyObservation`。输入 `status:200`、`finalUrl:'https://www.pixiv.net/users/18026'`、`headers:{accountUid:'',pageKind:'',contentType:'text/html'}`，`expected` 取同站、P、UID 18026，注入 `fetchGet` 返回 HTTP 200 和 `{error:false,body:{userId:18026}}`。分别给主页加 `cfMitigated:'challenge'`、把 `pageKind` 设为 `'error'`，两例都实际发起画师资料核验并返回 `{"verdict":"success","reason":"same_account_homepage"}`。期望两例保持 `uncertain`。这是 r3 新增分支造成的同一恢复门槛缺口，纳入 F-02。该问题已跨 r1–r3，按 `REVIEW.md` §4.1 触发熔断，回到主页证据和账号存在性各自承担的义务重新设计。

## F-03 · OPEN · 两账同步，946 新增证据区间越界

类别为证据锚点失真（`REVIEW.md` §1.1，`AGENTS.md` §5）。835 的 `input-resolve.js:61,231` 对应实际取主页与 `resolveIdentifyInput`，已修复 r2 错指。`loc`、`ev`、`status` 对照 835、920、946 三行均一致。`verify-batch-table.mjs B12` PASS。

`artifacts/B12/fill.json:835`、`artifacts/B12/rule-table.md:129` 新增 `src/server/account-health/page-identity.js:1-32`。受审工作区文件在第 31 行闭合并结束，`rg -n '^' src/server/account-health/page-identity.js | Select-Object -Last 4` 末行 `31:}`。因此 946 的新锚点仍有越界，需与最终候选同步再生。

## F-05 · CLOSED · 旧式主页匹配自报头仍强制核验

`src/server/identity/input-resolve.js:69`–`:82` 先核对入口与终点 UID，再从旧式入口或终点进入 `verifyPixivHomepage`，匹配自报头无法短路这条义务。`835-homepage-evidence.test.mjs` 的 r2 反例独立通过，观察到 `/ajax/user/9001` 请求、结果 `uncertain`、绑定表为空。831 相关用例全部通过。

## F-06 · 新增 FAIL · Pixiv 画师证据出现第二套规则

类别为重复权威实现（`REVIEW.md` §1.4，最高要求 3、5）。`artifacts/B12/rulings.md:134`、`:148`–`:150` 的画师存在信号为正确端点 HTTP 200、`error:false` 和 `userId` 精确匹配。生产 Pixiv 适配器 `src/server/platform/adapters/pixiv.js:105`–`:124` 与 `src/server/identity/artist-existence.js:24` 复用 `src/server/platform/pixiv-user-verdict.js:25` 的严格规则。r3 新增 `src/server/account-health/page-identity.js:21`–`:30` 独立解析相同端点，只排除 `error === true`。

复用 F-02 的离线探活调用，把主页设为无合成头的 HTTP 200，并将画师接口正文改成 `{body:{userId:18026}}`，即缺失 `error`。实际仍为 `success/same_account_homepage`。同一响应映射到既有 `pixivUserVerdict` 时走 `uncertain/identity_mismatch`，因 `error === false` 不成立。两份实现对同一份画师证据产生不同结论，系 r3 新增出口所致。

## 独立运行记录

| 命令 | 实际输出 |
| --- | --- |
| `node --test tests/unit/b12/946-debt11-production-baseurl.test.mjs tests/unit/account-health/probe-verdict.test.js tests/unit/b12/878-login-fault-vs-network.test.mjs tests/unit/b12/835-homepage-evidence.test.mjs "tests/unit/b12/831-*.test.mjs" "tests/integration/b12/831-*.test.mjs"` | `tests 58 / pass 58 / fail 0 / skipped 0`，退出码 0 |
| `node --test "tests/integration/account-health/*.test.js"` | `tests 36 / pass 36 / fail 0 / skipped 0`，退出码 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，158 已实现、3 待依赖、1 未实现 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1839` |
| `node tools/export-contract.mjs --seqs 835,920,946 --out <临时目录>/snapshot.json` | `SNAPSHOT modules=452 seq=256/3 missing=0 state=21` |
| `Get-ChildItem src,tests,tools -Recurse -File` 按钩子扩展名过滤 `Length -gt 20000`，`(Get-Item src/server/main.js).Length` | `CODE_COUNT=0`，`main.js=19763` |

WARNING W-01（候选门禁）。使用 `node --input-type=module` 递归读取 `src`、`tests`、`tools`，按正斜杠相对路径排序，逐项拼接路径、NUL、文件 SHA-256 原始 32 字节、LF 后取整体 SHA-256。实得 `files=1385 totalBytes=6860244 fingerprint=76526a0e52a979d0d35b7b10af237b5a4bb3f24211eff28c565189f87622dc05`。派单为 `1385 / 6860268 / daa767c6753ca38425ba069a1073db5ecf3c43319574847462e2834c1e711bbc`。`Get-Item` 实测 `page-identity.js` 为 1519 B，整改报告登记 1543 B。指纹门禁未通过，派单指纹对应的字节快照未获验证。本报告的功能 FAIL 以实际工作区快照为证，指纹差异另记，未计作产品缺陷。

B12_M6_FIRST_R3_END: closed=1/3 fail=3 warn=1
