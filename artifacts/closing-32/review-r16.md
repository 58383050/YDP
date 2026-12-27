# CLOSING-32 独立审核 r16

## 候选与范围

`BATCH=B03`，`SEQ=25`。以 `artifacts/closing-32/review-r15.md` 为基线，核 `rem-r15.md` 对应的 F-12、直接调用方和账目。Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。整改报告 SHA-256 `91444e0479317311bcb242ebdc1b1132975ddd8d57afc83eaa593f91b044d41d`。`src/`、`tests/` 和三份账目共 1792 个文件，按路径排序，每行以文件 SHA-256、两个空格、路径和 LF 组成清单。清单 SHA-256 `a77ed31ee1f3e437f8f74664ffd25a29ee58a3b6cb4cee7d20eccbeccc2e672d`。

## F-12 仍阻断

**类别为需求义务失真（`REVIEW.md` §1.1）。** G-CAND-155、163、165 要求验证已保存的同一账号真实正常主页，排除错误页，证据不足时保持不确定。原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1031–1034,1043–1046`。

### r15 两项原回归已修正

原样执行 `review-r15.md` 的脚本，5/5 通过，退出 0。`artistDiscordServerIconCommissions` 为 `success / active / 0`，`siteMaintenanceWorkInProgress` 为 `uncertain / disabled / 1703196800000`。`review-r14.md` 8/8，`review-r13.md` D 站 6/6 和 P 站 8/8，`review-r12.md` D 站 6/6 和 P 站 6/6，各段退出 0。`node artifacts/closing-32/_repro-r15-matrix.mjs` 71 例全部通过，`BAD=0`。以 Python `html.entities.html5` 对照 `decodeEntities`，17 个命名空白写法全部相符。

### 逗号截断与接口词邻接各有一项回归

沿用真实停用路由、回环 HTTP 和临时数据库，逐例登记 D 站 `db-3` 的已保存主页 `/users/123`。停用后推进时钟 30 天，`runDueProbes()` 确认访问该路径。各响应为 HTTP 200，保留同一账号标题与 `<h1>`。

| 样本 | 期望 | 实测 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `artistCoordinateAdjectives`，`Temporarily unavailable for detailed, full color portrait commissions.` | 恢复 | **`uncertain / disabled / 1703196800000`** |
| `artistAdjectivesWithoutCommaControl`，同一说明仅删逗号 | 恢复 | `success / active / 0` |
| `siteCoordinatedApiRequests`，`Temporarily unavailable for API and browser requests. Please try again later.` | 复检 | **`success / active / 0`** |
| `siteApiRequestsControl`，同一告示仅删 `and browser` | 复检 | `uncertain / disabled / 1703196800000` |
| `siteMaintenanceCommaControl`，r15 逗号后另起维护子句的原反例 | 复检 | `uncertain / disabled / 1703196800000` |

- `src/server/account-health/page-identity.js:94–99,157–167` 的 `COMPLEMENT_BREAK` 在第一个逗号强制结束补语。实测捕获 ` for detailed`，词数组仅 `["detailed"]`，`head=-1`，页面被判不可用。这里逗号分隔同一委托的两个修饰语。删去逗号后，`commissions` 仍在捕获内，同一资料页即恢复。
- `page-identity.js:137–150,162–170` 只检查两义名词左侧紧邻的一个词，或右侧介词短语末词。`for API and browser requests` 的实测词数组为 `["api","and","browser","requests"]`，`head=3`，`namesInterfaceTarget=false`。API 是并列修饰语的一部分，告示仍然明确描述站点请求失败。候选却将它判为画师服务；删掉 `and browser` 后 `api` 恢复相邻，告示被正确拦截。
- 将当前候选中的逗号截断和语法位置判定仅在内存恢复到 `review-r15.md` 所述的旧条件，两例的主页判定分别由候选 `false/true` 变回 `true/false`，确认回归来自本轮改动。实际状态经 `page-identity.js:196–207` → `probe-verdict.js:94–105` → `probe-runner.js:57–67,204–209` 写入，站点告示样本恢复账号并清掉复检。按 `REVIEW.md` §4.1 保留 F-12 熔断记录。执行席需重审归属证据，或由主控提交用户裁定证据边界。

### 可运行复现

仓库根目录执行以下 PowerShell。只替换 r9 夹具的样本，保留停用、探活、入库、访问路径与状态断言。实测 `tests 5 / pass 3 / fail 2`，退出 1。

```powershell
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@'
const profile = (message) => '<main><h1>db-3</h1><p>' + message + '</p></main>';
const cases = [
  ['artistCoordinateAdjectives', profile('Artist profile. Temporarily unavailable for detailed, full color portrait commissions. Existing clients can still contact me.'), 'success'],
  ['artistAdjectivesWithoutCommaControl', profile('Artist profile. Temporarily unavailable for detailed full color portrait commissions. Existing clients can still contact me.'), 'success'],
  ['siteCoordinatedApiRequests', profile('Temporarily unavailable for API and browser requests. Please try again later.'), 'uncertain'],
  ['siteApiRequestsControl', profile('Temporarily unavailable for API requests. Please try again later.'), 'uncertain'],
  ['siteMaintenanceCommaControl', profile('Temporarily unavailable for maintenance, work will be completed shortly. Please try again later.'), 'uncertain'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
```

## 五项判据与账目

1. 功能完整未满足，证据为上述两项状态回归。三份账目的 `loc`、`plan`、`ev`、`status` 与 `rows-update-r15.json` 逐字段一致。seq 148、156、158 分别对应 G-CAND-155、163、165，批次表 `rule-table.md:38,46,48`。锚点 `page-identity.js:196–207` 及两份运行用例均命中。验收矩阵共 555 行，原件 536 行前六列逐行一致。B03 分布为 151 已实现、30 未实现、15 待依赖。G 行终态随全批次收口第二段执行。
2. 模块化。`page-identity.js:5–6,196,211` 经公开函数消费 HTML 文档结构与 Pixiv 用户判定。`probe-verdict.js:8,87,98` 是两个主页核验出口的生产调用方。直接用例经公开判定或 P 站核验入口取证。去掉账号主页核验，两份输出同时失去用途。无新增继承，`INTERFACE_WORDS` 仅有 `.has()` 读方，匹配对象、词数组及带全局标志的正则均在调用内产生。与 r14 的归属快照对照，521 模块、31 个状态持有者和 seq 覆盖集合一致。实测代码超限数为 0。
3. 告示归属仍集中在 `isArtistScope()` 和其直接辅助函数，r14 整段接口词优先规则已移除。无第二套权威实现、覆写链或迁移。
4. 新增逻辑没有公开接口。接稿服务名、两义名词、无服务名词分支均有实跑路径，调用方继续提供既有 URL 和平台身份契约。
5. 本轮归属变化集中于补语边界及接口对象判据。两个失效条件均可追到同一处实现及对应调用，字符解码与探活状态写入继续走原入口。

## 独立门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3282 / pass 3281 / fail 0 / cancelled 0 / skipped 1`，`783051.2095 ms` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0`，实现 13163 B，两份测试 6684 B 和 6804 B |
| 定向串行复验 | 85 个文件，退出 0，`tests 431 / pass 431 / fail 0 / skipped 0` |

体积依派单检查 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。无后缀过滤时测得 103 个超限文件（101 PNG、2 JSON）。运行使用 Node v24.21.0、ripgrep 15.2.0，仅在测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。

唯一跳过项为 `r5 B1 监听不过`，候选端口 7911–7918 被本机现有代理占用。Windows 对本轮自建短命子进程执行 `taskkill /T /F` 实测退出 1、拒绝访问，JXL 恢复用例卡在同一清理环节。核实本轮测试进程链、监听端口和临时库的回环健康响应 `HTTP 200 / db_corrupt` 后，仅结束该用例启动的临时服务。原全仓命令继续执行，JXL 用例通过（40524.4105 ms）。

收尾复核 1792 个候选文件、整改报告与起始指纹一致。仅写本审核报告，未提交。

CLOSING32_AUDIT_R16: FAIL
