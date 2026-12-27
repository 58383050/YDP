# CLOSING-32 独立审核 r17

## 候选与范围

`BATCH=B03`，`SEQ=25`。以 `artifacts/closing-32/review-r16.md` 为基线，核 `rem-r16.md` 的 F-12、直接调用方和账目。Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。整改报告 SHA-256 `9690e6e67f1fa5226d53bb6a467c0e745629efdd507bfbc4eeef08fcc8134ff9`。`src/`、`tests/` 和三份账目共 1792 个文件，按路径排序，每行记录文件 SHA-256、两个空格、路径和 LF。清单 SHA-256 `485c15a2978c081c06ef809361a549e28159b29bba02dcf149e57285181da078`。

## F-12 仍阻断

**类别为需求义务失真（`REVIEW.md` §1.1）。** G-CAND-155、163、165 要求验证已保存的同一账号真实正常主页，排除错误页，证据不足时保持不确定。原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1031–1034,1043–1046`。

### r16 两项原回归已修正

原样运行 `review-r16.md` 的 PowerShell 复现脚本，5/5 通过，退出 0。带逗号的并列接稿修饰语样本 `artistCoordinateAdjectives` 为 `success / active / 0`，站点告示 `siteCoordinatedApiRequests` 为 `uncertain / disabled / 1703196800000`。`review-r15.md` 5/5、`review-r14.md` 8/8、`review-r13.md` 的 D 站 6/6 和 P 站 8/8、`review-r12.md` 的 D 站 6/6 和 P 站 6/6，各段均退出 0。`node artifacts/closing-32/_repro-r15-matrix.mjs` 实测 71 例全通过，`BAD=0`。对照 Python `html.entities.html5`，共享解码器的 17 个命名空白写法全部一致。

### 两处归属判定仍有回归

沿用真实停用路由、回环 HTTP 和逐例独立的临时数据库。登记 D 站 `db-3` 的已核实主页 `/users/123`，停用后推进 30 天，`runDueProbes()` 访问该路径。各响应均为 HTTP 200，保留相同账号标题和 `<h1>`。

| 样本 | 期望 | 实测 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `siteMaintenanceWorkResumes`，`Temporarily unavailable for maintenance, work resumes shortly. Please try again later.` | 复检 | **`success / active / 0`** |
| `siteMaintenanceWorkWillResumeControl`，只将 `resumes` 改成 `will resume` | 复检 | `uncertain / disabled / 1703196800000` |
| `artistDiscordServerIconDesignRequests`，画师暂不接 Discord 服务器图标设计请求 | 恢复 | **`uncertain / disabled / 1703196800000`** |
| `artistDiscordIconDesignRequestsControl`，同一说明仅删 `server` | 恢复 | `success / active / 0` |
| `siteCoordinatedApiRequestsControl`，站点暂不接受 API 和浏览器请求 | 复检 | `uncertain / disabled / 1703196800000` |

- `src/server/account-health/page-identity.js:133–151,175–192` 用封闭助动词和系动词表判逗号后是否另起子句。`work resumes shortly` 已有主语和限定动词，但无词表项，补语实测保留为 ` for maintenance, work resumes shortly`，`head=work`。归属变成画师服务，维护页通过 `isNormalHomepage()`。`work will resume shortly` 命中 `will`，控制组正确复检。
- `page-identity.js:156–160,183–192` 把两义名词左侧整个区域交给接口词表。`Discord server icon design requests` 中 `server` 表示图标的用途，代码却把它当成 `requests` 的接口依据。实测 `head=requests`、`namesInterfaceTarget=true`。删去 `server` 后同一资料页恢复。r15 的 `commissions` 原样本仍正确，因为它在 `:189` 提前返回。
- 仅在内存中复原上一候选的逗号截断和紧邻接口词条件，两例 `pageUnavailable()` 均恢复正确，依次为维护告示 `false → true`、图标设计请求 `true → false`。候选的状态写入路径是 `page-identity.js:218–229` → `probe-verdict.js:94–105` → `probe-runner.js:57–67,204–209`。维护样本实测产生 `success`，恢复账号并取消复检。两例同属 F-12，分别直接关联本轮新增的谓语判据、左侧修饰区扩大。按 `REVIEW.md` §4.1 保留熔断记录，由执行席重审判定依据，或由主控提请用户裁定证据边界。

### 可运行复现

在仓库根目录运行。脚本替换 r9 夹具的样本，停用、探活、实际路径和入库断言沿用原夹具。独立实测 `tests 5 / pass 3 / fail 2`，退出 1。

```powershell
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@'
const profile = (message) => '<main><h1>db-3</h1><p>' + message + '</p></main>';
const cases = [
  ['siteMaintenanceWorkResumes', profile('Temporarily unavailable for maintenance, work resumes shortly. Please try again later.'), 'uncertain'],
  ['siteMaintenanceWorkWillResumeControl', profile('Temporarily unavailable for maintenance, work will resume shortly. Please try again later.'), 'uncertain'],
  ['artistDiscordServerIconDesignRequests', profile('Artist profile. Temporarily unavailable for Discord server icon design requests. Existing clients can still contact me.'), 'success'],
  ['artistDiscordIconDesignRequestsControl', profile('Artist profile. Temporarily unavailable for Discord icon design requests. Existing clients can still contact me.'), 'success'],
  ['siteCoordinatedApiRequestsControl', profile('Temporarily unavailable for API and browser requests. Please try again later.'), 'uncertain'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
```

## 五项判据与账目

1. 功能完整未满足。两项状态错误及运行证据见上。`fill.json`、`rule-table.md` 和工作验收矩阵中的 `loc`、`plan`、`ev`、`status` 对 `rows-update-r16.json` 逐字段一致。seq 148、156、158 对应 G-CAND-155、163、165，批次表 `rule-table.md:38,46,48`，`page-identity.js:218–229` 及两份用例锚点命中。矩阵 555 个数据行，原件 536 行前六列逐行一致。B03 为 151 已实现、30 未实现、15 待依赖。G 行终态随全批次收口第二段执行。
2. 模块化核对。`page-identity.js:5–6` 只使用 HTML 模型与 P 站判定的公开函数。`probe-verdict.js:8,87,98` 生产调用其两个出口，分别取得保存主页正常结构和 P 站同一 UID 的证据。直接测试经公开判定或 P 站核验入口验证，`html-document.js` 的两个导出均服务于文档证据读取。移走账号主页核验时前两个输出一并失去用途，移走 HTML 证据读取时后两个输出亦然。未新增继承。`CLAUSE_PREDICATE` 与 `INTERFACE_WORDS` 初始化后只有 `.has()` 调用，数组和带 `g` 的正则均在调用内创建。与 r15 快照对照，521 模块、31 个状态持有者及 seq 覆盖集合一致。代码文件超限数为 0。
3. 告示归属仍由 `isArtistScope()` 及其辅助函数负责，原统一逗号截断常量已删除。无第二套权威实现、覆写链或迁移。
4. 无新增公开面。新增逗号处理的截断与保留路径都有实跑样本，平台、UID 与保存 URL 仍由现有调用层传入。
5. 变化集中于补语边界和接口对象的单处实现。两类错误均可追溯到这两个判断，HTML 解码和状态写入从现有入口执行。

## 独立门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3283 / pass 3282 / fail 0 / cancelled 0 / skipped 1`，`788738.6782 ms` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0`，实现 14324 B，两份测试 9331 B 和 7818 B |
| 定向串行复验 | 85 个文件，退出 0，`tests 432 / pass 432 / fail 0 / skipped 0` |

体积依派单检查 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。无后缀过滤时测得 103 个超限文件（101 PNG、2 JSON）。运行使用 Node v24.21.0、ripgrep 15.2.0，仅在测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。

唯一跳过项为 `r5 B1 监听不过`，候选端口 7911–7918 被本机现有代理占用。Windows 对本轮自建短命子进程执行 `taskkill /T /F` 实测退出 1、拒绝访问，JXL 恢复用例卡在清理环节。核实本轮测试进程链、监听端口和临时库的回环健康响应 `HTTP 200 / db_corrupt` 后，仅结束该用例启动的临时服务。原全仓命令继续执行，JXL 用例通过（37522.5383 ms）。

收尾复核 1792 个候选文件、整改报告和 Git HEAD 与起始记录相符。仅写本审核报告，未提交。

CLOSING32_AUDIT_R17: FAIL
