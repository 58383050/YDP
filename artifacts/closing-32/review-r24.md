# CLOSING-32 独立审核 r24

## 候选与判据

`BATCH=B03`，`SEQ=25`。基线为 `artifacts/closing-32/review-r23.md`，候选为 `rem-r23.md` 对应工作树。按用户 2026-12-09 裁决，账号 404/停用后定期探活遇到维护或不可用告示即判不确定、保持停用。按 2026-12-11 裁决，`REVIEW.md` §1 的五类问题须有可复现证据才作阻断，合成句式与标点变体依 §2–§3 记 WARNING。正常主页义务见 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:983–986,1031–1034,1043–1046` 的 G-CAND-155、163、165。

Git HEAD `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。`rem-r23.md` SHA-256 `7ab7bca96fcacc975469bd1035c018ea70c2fa8d19a1f0db19f8ac1a0552fdd3`，`review-r23.md` SHA-256 `aca6eb95c8526744a20e39606a65a8a7e8b28d3f9ac1c1621054a2cde554fa98`。受 Git 跟踪及未忽略的 `src/`、`tests/` 文件与三份账目共 1799 个文件。按路径排序，每行写文件 SHA-256、两个空格、路径和 LF，清单 SHA-256 `c56f35768b3d187ece6152970519dc2fbb02c9ffd7d9376ebfbfa00f73486a74`。

## FAIL

无（0 项）。F-12 的四个 r23 遗留样本全部通过，以下两个合成边界按 2026-12-11 裁决放行。

## WARNING

| 编号 | 位置 | 实测与归类 |
| --- | --- | --- |
| W-01 | `src/server/account-health/page-notice.js:61–75,97–105` | 合成正常资料页的独立行只有他人账号链接 `unavailable-alice`，本人为 `db-3`。分类 `uncertain / not_normal_homepage`。与整改报告「方向」一致，会保守保持停用。该行为只有合成样本证据，按 12 月 11 日口径放行。 |
| W-02 | `src/server/account-health/page-notice.js:61–75,82–98,115–117` | 合成本人标识 `unavailable-retry` 与正文 `Unavailable-<a href="#retry">Retry</a>` 渲染后同形。词尾前瞻同时作用于名字和告示，分类 `success / same_account_homepage`。这是合成名字与紧凑标点的碰撞，按 12 月 11 日口径放行。 |

## F-12 复验

从 `review-r23.md` 逐字提取 PowerShell 复现运行，退出 0，`tests 9 / pass 9 / fail 0`。真实停用路由、独立库和定期待检路径沿用 r20 夹具。D 站响应通过回环 HTTP，P 站响应经注入。四个遗留失败样本实测如下。

| r23 样本 | verdict / 状态 / 下次复检 | P 站画师接口调用 |
| --- | --- | --- |
| D 站已保存主页 200，连字符紧接重试链接 | `uncertain / disabled / 1703196800000` | 0 |
| D 站已保存主页 200，连字符紧接重试文案 | `uncertain / disabled / 1703196800000` | 0 |
| D 站可信 404，连字符紧接重试链接 | `uncertain / disabled / 1703196800000` | 0 |
| P 站 200，连字符紧接重试链接 | `uncertain / disabled / 1703196800000` | 0 |

四个带空格对照同判，正常 `unavailable-alice` 仍为 `success / active / 0`。r19、r20、r21、r22 原复现分别 7/7、7/7、6/6、9/9 通过。r19、r20、r21 分类矩阵分别 `CASES=26 BAD=0`、`CASES=19 BAD=0`、`CASES=28 BAD=0`。`node artifacts/closing-32/_repro-r23-wordend.mjs` 的 11 例 `BAD=0`。

额外从公开分类入口验证 8 例，输出 `OBSERVATIONS=8`。本人正常页恢复，本人与标准不可用、维护或不同词尾的紧凑告示共存时均判 `uncertain`。同一 UID 的无告示可信 404 仍判 `still_not_recovered`，带告示可信 410 判 `uncertain`。余下两例对应 W-01 和 W-02。在已核实标识的三个实际消费路径内，未复现符合 12 月 11 日阻断口径的功能回归。

### 可运行复验

在仓库根目录的独立 PowerShell 进程执行。先原样运行 r23 复现。

```powershell
$raw=Get-Content -Raw -Encoding UTF8 'artifacts/closing-32/review-r23.md'
$section=[regex]::Match($raw, '(?m)^\x60\x60\x60powershell\r?\n(?<program>[\s\S]*?)\r?\n\x60\x60\x60\r?$')
if (-not $section.Success) { throw 'Missing baseline fixture' }
& ([scriptblock]::Create($section.Groups['program'].Value))
```

下段记录候选的实际分类，最后两行样本用于复现 WARNING。

```powershell
@'
import assert from 'node:assert/strict';
import { classifyObservation } from './src/server/account-health/probe-verdict.js';
const saved = 'https://danbooru.donmai.us/users/123';
const own = 'unavailable-alice';
const link = '<p>Unavailable-<a href="#retry">Retry</a></p>';
const observations = [
  { name: 'own_name_clean', uid: own, content: '<p>Gallery and profile.</p>', expect: 'success' },
  { name: 'own_name_plus_standard_notice', uid: own, content: '<p>Temporarily unavailable.</p>', expect: 'uncertain' },
  { name: 'own_name_plus_maintenance', uid: own, content: '<p>Under maintenance.</p>', expect: 'uncertain' },
  { name: 'own_name_plus_distinct_compact_link', uid: own, content: link, expect: 'uncertain' },
  { name: 'trusted_404_own_name_only', uid: own, status: 404, content: '<p>Not found.</p>', expect: 'still_not_recovered' },
  { name: 'trusted_410_own_name_plus_standard_notice', uid: own, status: 410, content: '<p>Temporarily unavailable.</p>', expect: 'uncertain' },
  { name: 'warning_third_party_name', uid: 'db-3', content: '<p><a href="/users/345">unavailable-alice</a></p>', expect: 'uncertain' },
  { name: 'warning_exact_tail_collision', uid: 'unavailable-retry', content: link, expect: 'success' },
];
for (const { name, uid, status = 200, content, expect } of observations) {
  const obs = {
    status, finalUrl: saved, redirectedOffDomain: false, errorKind: null,
    headers: { contentType: 'text/html' },
    body: '<html><head><title>' + uid + ' - Danbooru</title></head><body><h1>' + uid + '</h1>' + content + '</body></html>',
  };
  const result = await classifyObservation(obs, {
    platform: 'D', accountUid: uid, baseUrl: new URL(saved).origin, homepageUrl: saved, isHomepage: true,
  });
  console.log(name, result.verdict, result.reason);
  assert.equal(result.verdict, expect, name);
}
console.log('OBSERVATIONS=' + observations.length);
'@ | node --input-type=module -
exit $LASTEXITCODE
```

## 五项判据与账目

1. **功能完整。** F-12 四个遗留样本已闭合，见 `155-page-notice-tight-hyphen.test.mjs:34,50`、`155-trusted-404-notice.test.mjs`、`155-pixiv-homepage-notice.test.mjs` 和 `tests/integration/b03/155-saved-homepage-maintenance.test.mjs` 的 155/F-12 用例与前述原脚本独立输出。seq 148、156、158 对应 G-CAND-155、163、165，`artifacts/B03/rule-table.md:38,46,48`。`loc`、`plan`、`ev`、`status` 在三份账目与 `rows-update-r23.json` 逐字段一致，实现锚点和用例路径可达。工作矩阵 555 个数据行，原件 536 行的前六列逐行相同。B03 196 行，151 已实现、30 未实现、15 待依赖。G 行终态按第二段统一判定。
2. **模块化。** `page-notice.js:115` 仅导出 `hasPageNotice`，通过 `html-document.js:347` 读取文档证据，三个生产消费点是 `page-identity.js:65`、`probe-verdict.js:65,93`。移走页面告示判断，三个消费点对其结果的需求一并消失。`page-identity.js:61,74` 的两个输出同属主页身份确认，调用方 `probe-verdict.js:94–105` 分别用于 P 站真实主页和已保存主页。`probe-verdict.js:48` 的唯一输出是探活观测分类，消费方是 `probe-runner.js:105,180`。三处传入既有账号标识，无深引用或新增继承。词尾和两个正则在调用内构造，转义替换在同次调用内执行。快照仍为 522 模块、31 个状态持有者，seq 覆盖集合无减少，新增 `155-` 用例可检索。
3. **规则单一。** 两支不可用识别共享 `noticeWordEnd`，三处共用 `hasPageNotice`。身份判定继续由既有 `identityOf` 与主页身份函数承载。本轮无第二套告示规则、覆写、旁路或迁移。
4. **公开面与校验。** `hasPageNotice` 的新参数已接到三个真实调用点。`ownNameTail` 的有尾、无尾分支分别由 `unavailable-alice` 与 `db-3` 触达。本轮无新增仅测试调用的公开函数或重复身份校验。
5. **修改空间。** 告示词和词尾规则集中在 `page-notice.js:57–105`。调整词尾可复用同一处实现，既有可见文本提取、主页身份确认及调度持久化各保留一份权威实现。

## 独立门禁

| 命令或检查 | 实测结果 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出 0，`tests 3302 / pass 3301 / fail 0 / cancelled 0 / skipped 1`，`833144.3392 ms` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03` |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按钩子代码后缀查 `>20000 B` | 1640 个代码文件，`CODE_COUNT=0`。三个改动实现为 7353、5137、7487 B，四份用例为 2968、4143、4837、19445 B |
| `src/`、`tests/` 全后缀查 `>20000 B` | 103 个超限文件，其中 PNG 101 个、JSON 2 个。代码门禁依 `PLAYBOOK.md` §13 核对 |
| `tests/unit/account-health` 和 `tests/integration/b03` 定向串行复验 | 49 个文件，`tests 234 / pass 234 / fail 0 / skipped 0`，退出 0 |
| 离线需求包校验 | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`，原件 G 行 536 |

Node v24.21.0、ripgrep 15.2.0。仅在测试子进程清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。

唯一跳过项为 `r5 B1 监听不过：不发起探测、整口不合格`（2.3494 ms），候选端口 7911–7918 被本机代理占用，用例按环境不可构造跳过。

JXL 恢复用例卡在 Windows 清理阶段。核对本轮测试进程链、回环监听 `127.0.0.1:1058`、`/api/health` 响应 `HTTP 200 / db_corrupt` 及临时备份目录 `r275-jxl-npm-YxSGmb`，确认身份后仅结束该用例启动的临时服务。原测试继续，`80 npm start 在解码器缺失时仍能进入数据库恢复模式` 报告通过（60112.8736 ms）。

收尾复核 1799 个候选文件、整改报告、基线报告和 Git HEAD 与起始指纹一致。仅写入本审核报告，未提交。

CLOSING32_AUDIT_R24: PASS
