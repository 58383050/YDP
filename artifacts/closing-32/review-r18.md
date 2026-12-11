# CLOSING-32 独立审核 r18

## 候选与范围

`BATCH=B03`，`SEQ=25`。以 `artifacts/closing-32/review-r17.md` 为基线，核 `rem-r17.md` 的 F-12、直接调用方和账目。Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。整改报告 SHA-256 `80f1f3f24a9ca23b0dc56143b2fe6eeb1d80803247746bf191462ba432816338`。`src/`、`tests/` 和三份账目共 1792 个文件，按路径排序，每行记录文件 SHA-256、两个空格、路径和 LF。清单 SHA-256 `b1912474c092e1114dce5bc226b28bb166b98a51096e7e915a7351d6de353b1d`。

## F-12 仍阻断

**类别为需求义务失真（`REVIEW.md` §1.1）。** G-CAND-155、163、165 要求验证已保存的同一账号真实正常主页，排除错误页，证据不足时保持不确定。原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1031–1034,1043–1046`。

### r17 两项原回归已修正

原样运行 `review-r17.md` 的 PowerShell 复现脚本，5/5 通过，退出 0。`siteMaintenanceWorkResumes` 为 `uncertain / disabled / 1703196800000`，`artistDiscordServerIconDesignRequests` 为 `success / active / 0`。`review-r16.md` 5/5、`review-r15.md` 5/5、`review-r14.md` 8/8、`review-r13.md` D 站 6/6 和 P 站 8/8、`review-r12.md` D 站 6/6 和 P 站 6/6，各段退出 0。`node artifacts/closing-32/_repro-r17-matrix.mjs` 42/42，`_repro-r15-matrix.mjs` 71/71，均 `BAD=0`。对照 Python `html.entities.html5`，共享解码器的 17 个命名空白写法全部一致。

### 两类站点告示仍被判为恢复

沿用真实停用路由、回环 HTTP 和逐例独立的临时数据库。登记 D 站 `db-3` 的已核实主页 `/users/123`，停用后推进 30 天，`runDueProbes()` 访问该路径。各响应均为 HTTP 200，保留相同账号标题和 `<h1>`。

| 样本 | 期望 | 实测 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `siteMaintenanceQueuedRequests`，`Temporarily unavailable for maintenance, work will resume after we process queued requests. Please try again later.` | 复检 | **`success / active / 0`** |
| `siteMaintenanceQueueControl`，恢复条件改述为 `after we clear the queue` | 复检 | `uncertain / disabled / 1703196800000` |
| `siteCoordinatedApiMobileBrowser`，`Temporarily unavailable for API, mobile, and browser requests. Please try again later.` | 复检 | **`success / active / 0`** |
| `siteCoordinatedApiBrowserControl`，API 和浏览器两个并列项 | 复检 | `uncertain / disabled / 1703196800000` |
| `artistDiscordServerIconDesignControl`，画师暂不接 Discord 服务器图标设计请求 | 恢复 | `success / active / 0` |

- `src/server/account-health/page-identity.js:148–154,160–165` 查到逗号后 `work` 的下一词为 `will`，但因更远处还有 `requests`，`:153` 否决切分。尾部 `requests` 本身因无后继词也无法使分段识别为新子句。实测补语保留 ` for maintenance, work will resume after we process queued requests`，最终 `head=work`，告示被归给画师。控制组使用语义等价的 `clear the queue` 后保持复检。
- `page-identity.js:128–131,168–180,203–212` 先把修饰词之间的逗号丢弃，再判接口词是不是块末。`API, mobile, and browser requests` 中 `api` 后词为 `mobile`，既不紧邻 `requests`，也没有紧跟连词。实测 `head=requests`、`namesInterfaceTarget=false`，第一个并列项的接口证据丢失。候选的 42 例矩阵有 `REST, GraphQL and gRPC requests`，紧邻中心词的 `gRPC` 足以通过该样本，未验证唯一接口词位于首个逗号前的情况。
- 在内存中仅恢复 r16 的逗号后助动词判断和左侧接口词条件，两项告示的 `pageUnavailable()` 都由候选 `false` 变为 `true`。实际落库路径 `page-identity.js:238–249` → `probe-verdict.js:94–105` → `probe-runner.js:57–67,204–209`，两例均误恢复账号并清掉复检。两例直接对应本轮改动的子句与并列块判断。按 `REVIEW.md` §4.1 保留 F-12 熔断记录，由执行席重审证据归属，或由主控提请用户裁定边界。

### 可运行复现

在仓库根目录执行以下 PowerShell。仅替换 r9 夹具的样本，保留真实停用、探活、路径和入库断言。实测 `tests 5 / pass 3 / fail 2`，退出 1。

```powershell
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { throw 'Missing fixture' }
$caseBlock=@'
const profile = (message) => '<main><h1>db-3</h1><p>' + message + '</p></main>';
const cases = [
  ['siteMaintenanceQueuedRequests', profile('Temporarily unavailable for maintenance, work will resume after we process queued requests. Please try again later.'), 'uncertain'],
  ['siteMaintenanceQueueControl', profile('Temporarily unavailable for maintenance, work will resume after we clear the queue. Please try again later.'), 'uncertain'],
  ['siteCoordinatedApiMobileBrowser', profile('Temporarily unavailable for API, mobile, and browser requests. Please try again later.'), 'uncertain'],
  ['siteCoordinatedApiBrowserControl', profile('Temporarily unavailable for API and browser requests. Please try again later.'), 'uncertain'],
  ['artistDiscordServerIconDesignControl', profile('Artist profile. Temporarily unavailable for Discord server icon design requests. Existing clients can still contact me.'), 'success'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{param($match) $caseBlock})
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$program | node --input-type=module -
exit $LASTEXITCODE
```

## 五项判据与账目

1. 功能完整未满足。两项可运行状态反例见上。`fill.json`、`rule-table.md`、工作验收矩阵的 `loc`、`plan`、`ev`、`status` 对 `rows-update-r17.json` 逐字段一致。seq 148、156、158 对应 G-CAND-155、163、165，批次表 `rule-table.md:38,46,48`。`page-identity.js:238–249` 及两份用例锚点命中。矩阵 555 个数据行，原件 536 行前六列逐行一致。B03 为 151 已实现、30 未实现、15 待依赖。G 行终态随全批次收口第二段执行。
2. 模块化核对。`page-identity.js:5–6` 使用 HTML 模型与 Pixiv 用户判定的公开函数。`probe-verdict.js:8,87,98` 生产调用其两项导出，分别取得保存主页正常结构和 P 站同一 UID 证据。直接用例经公开判定或 P 站核验入口取证。移走账号主页核验，两项证据一起失去用途。`html-document.js` 的两个导出一并服务 HTML 证据读取。未新增继承，`MODIFIER_JOIN`、`INTERFACE_WORDS` 初始化后仅有 `.has()` 读方，带 `g` 的正则和词数组均在调用内生成。对照 r16 快照，521 模块、31 个状态持有者、覆盖集合相同。代码文件超限数为 0。
3. 告示归属仍由 `isArtistScope()` 和私有辅助函数负责。r16 谓语表及左侧任意词条件已移除，无另一套权威实现、覆写链或迁移。
4. 未新增公开面。`startsNewClause`、`isServiceNoun`、`headsModifierChunk` 均有实际生产调用，直接复验经现有探活入口覆盖。平台、UID、保存 URL 仍由上层传入。
5. 服务名词、连词、接口词各有单处定义。两处回归可分别追溯到子句切分和修饰块末词判断，无额外状态写入路径。

## 独立门禁

| 命令或检查 | 实际结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3284 / pass 3283 / fail 0 / cancelled 0 / skipped 1`，`803372.9208 ms` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`（196 行） |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子后缀查 `>20000 B` | `CODE_COUNT=0`，实现 15533 B，两份测试 11952 B 和 8967 B |
| 定向串行复验 | 85 个文件，退出 0，`tests 433 / pass 433 / fail 0 / skipped 0` |

体积依派单检查 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。无后缀过滤时测得 103 个超限文件（101 PNG、2 JSON）。运行使用 Node v24.21.0、ripgrep 15.2.0，仅在测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。

唯一跳过项为 `r5 B1 监听不过`，候选端口 7911–7918 被本机现有代理占用。Windows 对本轮自建短命子进程执行 `taskkill /T /F` 实测退出 1、拒绝访问，JXL 恢复用例卡在清理环节。核实本轮测试进程链、监听端口和临时库的回环健康响应 `HTTP 200 / db_corrupt` 后，仅结束该用例启动的临时服务。原全仓命令继续执行，JXL 用例通过（42342.5714 ms）。

收尾复核 1792 个候选文件、整改报告和 Git HEAD 与起始记录相符。仅写本审核报告，未提交。

CLOSING32_AUDIT_R18: FAIL
