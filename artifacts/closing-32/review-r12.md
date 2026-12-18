# CLOSING-32 独立审核 r12

## 候选及范围

`BATCH=B03`，`SEQ=25`。以 `artifacts/closing-32/review-r11.md` 为基线，审核 `rem-r11.md` 对应工作树。Git HEAD 为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。整改报告 SHA-256 为 `c9f37a4573638ed2bfb3833eb79ee5f70425a1b8d06dc0b6945978d3d62e0211`。将 `src/`、`tests/` 和三份账目的 1790 个路径排序，每行记录文件 SHA-256、两个空格、路径与 LF，所得清单 SHA-256 为 `ccb765433bf3db5436abd6e517ba09de136c13b59b0a14af7e97e73ffbf00872`。

## F-12 仍阻断

原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1025–1046` 的 G-CAND-155、162–165 要求确认已保存的同一账号真实正常主页，排除错误及拦截页，证据不足时保持不确定。本轮核查已保存主页的维护告示、资料说明、字符引用，以及共享解码器的 Pixiv 消费链。依 `REVIEW.md` §1.1 记录行为缺口，延续 §4.1 熔断记录。

**原样复测。** 独立运行 `review-r11.md` §「复跑 D 站夹具」脚本 6/6，退出 0。带原因的维护告示和两个等价命名空白写法都得到 `uncertain / disabled / 1703196800000`，正常资料及分号后的接稿说明均按预期恢复。Pixiv 正常 `&QUOT;` 用例也恢复到 `success / same_account_homepage`，只调用一次 UID 核实。

### D 站真实停用链仍有误恢复和漏恢复

使用回环 HTTP 和临时库，对账号 `db-3` 登记已核实主页 `/users/123`。逐例经真实 HTTP 路由停用，推进时钟 30 天，触发 `runDueProbes()`。实际请求保持同一保存路径，下表的主页响应均为 HTTP 200。

| 独立样本 | 预期 | 实际 verdict / 状态 / 下次复检 |
| --- | --- | --- |
| `networkRequestNotice`，`Temporarily unavailable for requests from this network. Please try again later.` | 保持停用并复检 | **`success / active / 0`** |
| `networkRequestNoticeControl`，同一网络告示加 `This page is` | 保持停用并复检 | `uncertain / disabled / 1703196800000` |
| `customCommissions`，正常资料写 `Temporarily unavailable for custom commissions.` | 恢复 | **`uncertain / disabled / 1703196800000`** |
| `customCommissionsControl`，同一资料去掉 `custom` | 恢复 | `success / active / 0` |
| `legacySpace`，正文 `Access&nbsp denied` | 保持停用并复检 | **`success / active / 0`** |
| `legacySpaceControl`，同一正文补上 `&nbsp;` 的分号 | 保持停用并复检 | `uncertain / disabled / 1703196800000` |

- `page-identity.js:89–98` 把 `for requests` 无条件归到账号主人的资料范围，实际丢掉了后面的 `from this network`，使明确的页面访问告示被放行。同一判据把真实资料中的 `for custom commissions` 漏在词表之外，反而判不确定。网络与接稿两个对照说明，词表命中与文案归属仍未对齐。
- `html-document.js:17–23` 要求命名字符引用以分号结束，`page-identity.js:120–122` 再将结果交给失败告示匹配。实际两种正文写法经独立的 Python `html.unescape` 都得到 `'Access\xa0 denied'`。候选对等价的可见告示给出相反结果。
- 两个误恢复样本沿 `src/server/account-health/probe-verdict.js:94–105` 输出成功，再由 `src/server/account-health/probe-runner.js:57–71,204–209` 恢复账号并停止复检。正常资料反例在相同链路保持停用并排复检。

独立复跑退出 1，6 例中 3 个对照通过，另 3 例与预期相反。命令复用 `review-r9.md` 现有的停用/探活夹具，只替换用例数据。

```powershell
$raw=Get-Content -Raw -Encoding UTF8 artifacts/closing-32/review-r9.md
$section=[regex]::Match($raw, '@''\r?\n(?<program>[\s\S]*?)\r?\n''@ \| node --input-type=module -')
if (-not $section.Success) { exit 2 }
$caseBlock=@'
const cases = [
  ['networkRequestNotice', '<main><h1>db-3</h1><p>Temporarily unavailable for requests from this network. Please try again later.</p></main>', 'uncertain'],
  ['networkRequestNoticeControl', '<main><h1>db-3</h1><p>This page is temporarily unavailable for requests from this network. Please try again later.</p></main>', 'uncertain'],
  ['customCommissions', '<main><h1>db-3</h1><p>Temporarily unavailable for custom commissions.</p></main>', 'success'],
  ['customCommissionsControl', '<main><h1>db-3</h1><p>Temporarily unavailable for commissions.</p></main>', 'success'],
  ['legacySpace', '<main><h1>db-3</h1><p>Access&nbsp denied</p></main>', 'uncertain'],
  ['legacySpaceControl', '<main><h1>db-3</h1><p>Access&nbsp; denied</p></main>', 'uncertain'],
];
'@
$program=[regex]::Replace($section.Groups['program'].Value,'(?s)const cases = \[.*?\];',[System.Text.RegularExpressions.MatchEvaluator]{ param($match) $caseBlock })
$program | node --input-type=module -
exit $LASTEXITCODE
```

### P 站共享解码器回归

`html-document.js:17–19` 使用 `name.toLowerCase()`，扩大到了 HTML 不识别的混合大小写名。Python 标准库实测 `html.unescape('&QUOT;')` 得到 `"`，`html.unescape('&QuOt;')` 保留 `&QuOt;`。用 `&QuOt;` 写 JSON 引号时，HTML 元素属性里的内容不能形成有效 JSON。候选却在 `page-identity.js:21–36` 生成有效 JSON，使 `probe-verdict.js:83–105` 认定真实正常主页。在仅读取候选、且只于内存复原 r11 的命名引用起点模式时，同一样本实测由 `success / same_account_homepage / lookup=1` 变为 `uncertain / not_normal_homepage / lookup=0`。这表明大小写宽松匹配在 P 站属于误放行，整改说明所记的只会更易拦截的方向不成立。

下面通过真实分类入口运行，所有回执均本地注入。合法大小写、SVG 自闭合、二次编码与未闭合 SVG 控制均通过。唯一失败样本 `nonEntityMixedQuote` 实际为 `success same_account_homepage ["/ajax/user/18026?full=1"]`，应为不确定且不查询。

```powershell
@'
import assert from 'node:assert/strict';
import {classifyObservation} from './src/server/account-health/probe-verdict.js';
const origin='https://www.pixiv.net';
const accountUid='18026';
const json=JSON.stringify({user:{18026:{userId:accountUid}}});
const cases=[
 ['literalWithSvg',json,'<svg viewBox="0 0 1 1"/>','success'],
 ['lowercaseQuote',json.replaceAll('"','&quot;'),'','success'],
 ['standardUppercaseQuote',json.replaceAll('"','&QUOT;'),'','success'],
 ['nonEntityMixedQuote',json.replaceAll('"','&QuOt;'),'','uncertain'],
 ['doubleEncodedQuote',json.replaceAll('"','&amp;QUOT;'),'','uncertain'],
 ['unclosedSvg',json,'<svg>','uncertain'],
];
let failures=0;
for (const [name,content,svg,expected] of cases) {
 const paths=[];
 const result=await classifyObservation({
  status:200, finalUrl:origin+'/users/'+accountUid, headers:{contentType:'text/html'},
  body:'<html><body>'+svg+'<meta name="preload-data" content=\''+content+'\'></body></html>',
 },{
  platform:'P',accountUid,baseUrl:origin,isHomepage:true,
  fetchGet(url) {
   paths.push(new URL(url).pathname+new URL(url).search);
   return {ok:true,status:200,body:{error:false,body:{userId:18026}}};
  },
 });
 console.log(name,result.verdict,result.reason,JSON.stringify(paths));
 try {
  assert.equal(result.verdict,expected);
  assert.deepEqual(paths,expected==='success'?['/ajax/user/18026?full=1']:[]);
 } catch (error) {
  failures++;
  console.error(error.message);
 }
}
process.exitCode=failures?1:0;
'@ | node --input-type=module -
```

## 拆分、依赖与账目

- 拆分边界成立。`html-document.js` 导出 `decodeEntities` 和 `documentElements`，均输出 HTML 的解析结果或文本值，移除 HTML 解析职责时两者都失去用途。`page-identity.js` 导出 `isNormalHomepage` 与 `confirmHomepageIdentity`，共同服务账号主页身份证据的获取和判定。移除主页身份核验时两条输出都没有现有调用需求。
- 实际依赖是 `probe-verdict.js:8` → `page-identity.js:5–6` → HTML 文档模型和 Pixiv 判定公开函数。HTML 模块无 import，生产消费者只有 `page-identity.js`，通过返回的记录接口读取 `attrs`、`text`、`hidden`、`chrome`，无反向依赖或对模块内部状态的读写。两份代码无继承、无新增模块级可变状态。
- `html-document.js:116–139,170,255` 仍用一个记号入口。`:184–185,277–278` 筛选后调用 `:194–198` 的三路处理，无此前重复校验和不可达分支。 `CLAUSE_BREAK` 派生两个子句边界使用点，旧分号回归已关闭。
- 归属快照为 521 个模块、31 个状态持有者。按现行代码复核，上述拆分的依赖、导出和状态登记一致。快照所记 `page-identity.js` 大小为 8142 B，现文件实际为 8308 B，故体积门禁以实测文件为准。`html-document.js` 为 13372 B。
- 按 `rows-update-r11.json` 对照 seq 148、156、158（G-CAND-155、163、165），`fill.json`、`rule-table.md`、验收矩阵三处的实现位置、验收计划、实际证据和状态各 3/3 一致。B03 表 196 行，工作矩阵 555 行，原件 536 行的前六列逐行一致。本轮更新的两个模块锚点和新增用例可定位。

## 门禁

| 指令或范围 | 独立实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`，151 已实现／30 未实现／15 待依赖 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按 Git 钩子后缀检查大于 20000 B 的代码文件 | `CODE_COUNT=0`，最大代码文件 `tests/integration/waterfall/view.test.js` 为 19926 B |
| B03 与账号健康单元、集成及 946⑤、835、831 直接消费方 | 82 个文件，`tests 416 / pass 416 / fail 0 / skipped 0`，退出 0 |

另外按 `AGENTS.md:105` 不筛后缀的命令逐字执行，得到 103 个大于 20000 B 的文件（101 个 PNG，2 个 JSON），均不在本次派单列明的代码扩展名范围。代码体积判据以 Git 钩子的扩展名筛选结果为准。

全仓命令 node --test --test-concurrency=1 用 Node v24.21.0、rg 15.2.0，测试进程内移除 HTTP_PROXY、HTTPS_PROXY、ALL_PROXY。退出 0，实得 tests 3275 / pass 3274 / fail 0 / cancelled 0 / skipped 1，耗时 793102.5837 ms。未传入跳过参数。

短期自建子进程实测 Windows 的 taskkill /T /F 退出 1，输出「错误: 拒绝访问」。JXL 恢复模式用例依赖这个命令清理，见 tests/integration/image/80-desktop-entry-jxl.test.mjs:114–120。核实全仓测试专属 JXL worker、其派生的回环测试服务及 /api/health 返回 db_corrupt 后，仅结束该临时子服务。原命令记录「✔ 80 npm start 在解码器缺失时仍能进入数据库恢复模式 (48231.0936ms)」并继续。

固定端口 7911–7918 被占用，端口池测试执行内置的退化断言。唯一跳过项为「r5 B1 监听不过」，同样源于候选端口被占用。全仓退出后，候选指纹和报告以外的工作树状态指纹与开审一致，Git HEAD 未变。

## 判定

r11 的六个 D 站样本和 Pixiv 合法大写命名引号样本已通过，按功能边界拆分成立。F-12 仍阻断。D 站复跑有两例错误页误恢复、一例正常页漏恢复。P 站把 HTML 无法解码的混合大小写写法当作有效的主页证据，现有分类入口误报恢复成功。功能完整未通过，五项判据未同时成立。仅写入本报告，未提交。

CLOSING32_AUDIT_R12: FAIL
